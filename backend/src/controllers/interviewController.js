const InterviewSession = require("../models/InterviewSession");
const InterviewQuestion = require("../models/InterviewQuestion");
const InterviewAnswer = require("../models/InterviewAnswer");
const InterviewReport = require("../models/InterviewReport");
const {
  generateQuestion,
  evaluateAnswer,
  generateFinalReport,
} = require("../services/interviewAiService");

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.userMessage = message;
  return error;
}

function clampQuestionCount(value) {
  const count = Number(value || 5);
  if (Number.isNaN(count)) return 5;
  return Math.max(1, Math.min(15, count));
}

function normalizeSetupPayload(body = {}) {
  return {
    role: String(body.role || "").trim(),
    experienceLevel: String(
      body.experienceLevel || body.level || "Fresher"
    ).trim(),
    interviewType: String(
      body.interviewType || body.type || "Technical"
    ).trim(),
    difficulty: String(body.difficulty || "Medium").trim(),
    jobDescription: String(body.jobDescription || "").trim(),
    questionCount: clampQuestionCount(body.questionCount),
  };
}

async function buildSessionDetail(session) {
  const [questions, answers, report] = await Promise.all([
    InterviewQuestion.find({ sessionId: session._id }).sort({ order: 1 }),
    InterviewAnswer.find({ sessionId: session._id }).sort({ createdAt: 1 }),
    session.reportId ? InterviewReport.findById(session.reportId) : null,
  ]);

  return {
    session,
    questions,
    answers,
    report,
  };
}

async function createAndAttachQuestion({
  session,
  order,
  askedQuestions,
  answerContext = "",
}) {
  const aiQuestion = await generateQuestion({
    role: session.role,
    experienceLevel: session.experienceLevel,
    interviewType: session.interviewType,
    difficulty: session.difficulty,
    jobDescription: session.jobDescription,
    askedQuestions,
    answerContext,
    questionCount: session.questionCount,
    nextOrder: order,
  });

  const questionDoc = await InterviewQuestion.create({
    sessionId: session._id,
    userId: session.userId,
    order,
    prompt: aiQuestion.question,
    category: aiQuestion.category,
    difficulty: aiQuestion.difficulty,
    followUpReason: aiQuestion.followUpReason,
  });

  session.currentQuestionId = questionDoc._id;
  session.currentQuestionIndex = order - 1;
  session.questionIds.push(questionDoc._id);
  session.lastActivityAt = new Date();
  await session.save();

  return questionDoc;
}

exports.startInterview = async (req, res, next) => {
  try {
    const userId = req.auth.userId;
    const payload = normalizeSetupPayload(req.body);

    if (!payload.role) {
      throw createError("Role is required.", 400);
    }

    const session = await InterviewSession.create({
      userId,
      role: payload.role,
      experienceLevel: payload.experienceLevel,
      interviewType: payload.interviewType,
      difficulty: payload.difficulty,
      jobDescription: payload.jobDescription,
      questionCount: payload.questionCount,
      status: "active",
      startedAt: new Date(),
      lastActivityAt: new Date(),
    });

    const firstQuestion = await createAndAttachQuestion({
      session,
      order: 1,
      askedQuestions: [],
    });

    res.status(201).json({
      sessionId: session._id,
      question: firstQuestion.prompt,
      questionId: firstQuestion._id,
      questionNumber: 1,
      totalQuestions: session.questionCount,
      session,
    });
  } catch (error) {
    next(error);
  }
};

exports.getSessions = async (req, res, next) => {
  try {
    const sessions = await InterviewSession.find({ userId: req.auth.userId })
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ sessions });
  } catch (error) {
    next(error);
  }
};

exports.getSessionById = async (req, res, next) => {
  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) {
      throw createError("Interview session not found.", 404);
    }

    const detail = await buildSessionDetail(session);
    res.json(detail);
  } catch (error) {
    next(error);
  }
};

exports.getNextQuestion = async (req, res, next) => {
  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) {
      throw createError("Interview session not found.", 404);
    }

    if (session.status === "completed") {
      throw createError("This interview session is already completed.", 400);
    }

    const askedQuestions = await InterviewQuestion.find({ sessionId: session._id })
      .sort({ order: 1 })
      .lean();

    const nextOrder = askedQuestions.length + 1;

    if (nextOrder > session.questionCount) {
      throw createError("All questions have already been generated for this session.", 400);
    }

    const nextQuestion = await createAndAttachQuestion({
      session,
      order: nextOrder,
      askedQuestions: askedQuestions.map((item) => item.prompt),
    });

    res.json({
      question: nextQuestion.prompt,
      questionId: nextQuestion._id,
      questionNumber: nextQuestion.order,
      totalQuestions: session.questionCount,
    });
  } catch (error) {
    next(error);
  }
};

exports.submitAnswer = async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId || req.body.sessionId;
    const answerText = String(req.body.answer || "").trim();
    const inputMethod = req.body.inputMethod === "voice" ? "voice" : "text";

    if (!sessionId) {
      throw createError("Session ID is required.", 400);
    }

    if (!answerText) {
      throw createError("Answer is required.", 400);
    }

    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.auth.userId,
    });

    if (!session) {
      throw createError("Interview session not found.", 404);
    }

    if (!session.currentQuestionId) {
      throw createError("No active question found for this session.", 400);
    }

    const questionDoc = await InterviewQuestion.findById(session.currentQuestionId);
    if (!questionDoc) {
      throw createError("Interview question not found.", 404);
    }

    const evaluation = await evaluateAnswer({
      role: session.role,
      experienceLevel: session.experienceLevel,
      interviewType: session.interviewType,
      difficulty: session.difficulty,
      question: questionDoc.prompt,
      answer: answerText,
    });

    const answerDoc = await InterviewAnswer.create({
      sessionId: session._id,
      questionId: questionDoc._id,
      userId: req.auth.userId,
      answerText,
      inputMethod,
      evaluation,
      answeredAt: new Date(),
    });

    session.answerIds.push(answerDoc._id);
    session.latestFeedbackSummary = evaluation.summary || "";
    session.lastActivityAt = new Date();

    const allQuestions = await InterviewQuestion.find({ sessionId: session._id })
      .sort({ order: 1 })
      .lean();

    const nextOrder = allQuestions.length + 1;

    if (answerDoc.evaluation?.score) {
      const numericScore = Number(answerDoc.evaluation.score) || 0;
      session.bestAnswerScore = Math.max(session.bestAnswerScore || 0, numericScore);
    }

    if (nextOrder > session.questionCount) {
      const allAnswers = await InterviewAnswer.find({ sessionId: session._id })
        .sort({ createdAt: 1 })
        .lean();

      const finalReportData = await generateFinalReport({
        role: session.role,
        experienceLevel: session.experienceLevel,
        interviewType: session.interviewType,
        difficulty: session.difficulty,
        questions: allQuestions.map((item) => item.prompt),
        answers: allAnswers.map((item) => item.answerText),
      });

      const report = await InterviewReport.create({
        sessionId: session._id,
        userId: req.auth.userId,
        overallScore: finalReportData.overallScore,
        categoryScores: finalReportData.categoryScores,
        strengths: finalReportData.strengths,
        weaknesses: finalReportData.weaknesses,
        repeatedMistakes: finalReportData.repeatedMistakes,
        recommendations: finalReportData.recommendations,
        readinessVerdict: finalReportData.readinessVerdict,
        personalizedImprovementRoadmap:
          finalReportData.personalizedImprovementRoadmap,
        summary: finalReportData.summary,
        questionAnalyses: allQuestions.map((question, index) => {
          const linkedAnswer = allAnswers[index];
          return {
            questionId: question._id,
            question: question.prompt,
            answer: linkedAnswer?.answerText || "",
            score: linkedAnswer?.evaluation?.score || null,
            summary: linkedAnswer?.evaluation?.summary || "",
            positives: linkedAnswer?.evaluation?.positives || [],
            missingPoints: linkedAnswer?.evaluation?.missingPoints || [],
            idealAnswer: linkedAnswer?.evaluation?.idealAnswer || "",
          };
        }),
      });

      session.reportId = report._id;
      session.overallScore = finalReportData.overallScore || null;
      session.status = "completed";
      session.completedAt = new Date();
      session.currentQuestionId = null;
      await session.save();

      return res.json({
        answerId: answerDoc._id,
        evaluation,
        feedback: evaluation.summary,
        isCompleted: true,
        report,
      });
    }

    const nextQuestion = await createAndAttachQuestion({
      session,
      order: nextOrder,
      askedQuestions: allQuestions.map((item) => item.prompt),
      answerContext: answerText,
    });

    await session.save();

    res.json({
      answerId: answerDoc._id,
      evaluation,
      feedback: evaluation.summary,
      nextQuestion: nextQuestion.prompt,
      questionId: nextQuestion._id,
      questionNumber: nextQuestion.order,
      totalQuestions: session.questionCount,
      isCompleted: false,
    });
  } catch (error) {
    next(error);
  }
};

exports.getReport = async (req, res, next) => {
  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) {
      throw createError("Interview session not found.", 404);
    }

    const report = await InterviewReport.findOne({
      sessionId: session._id,
      userId: req.auth.userId,
    });

    res.json(report || {});
  } catch (error) {
    next(error);
  }
};

exports.deleteSession = async (req, res, next) => {
  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) {
      throw createError("Interview session not found.", 404);
    }

    await Promise.all([
      InterviewQuestion.deleteMany({ sessionId: session._id }),
      InterviewAnswer.deleteMany({ sessionId: session._id }),
      InterviewReport.deleteMany({ sessionId: session._id }),
      session.deleteOne(),
    ]);

    res.json({ success: true, message: "Interview session deleted." });
  } catch (error) {
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  return exports.getSessions(req, res, next);
};
