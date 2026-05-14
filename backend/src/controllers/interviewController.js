const InterviewSession = require("../models/InterviewSession");
const InterviewQuestion = require("../models/InterviewQuestion");
const InterviewAnswer = require("../models/InterviewAnswer");
const InterviewReport = require("../models/InterviewReport");
const AskedQuestion = require("../models/AskedQuestion");
const fs = require("fs");
const { parseResume } = require("../services/resumeParserService");
const {
  analyzeInterviewContext,
  generateQuestion,
  evaluateAnswer,
  generateFinalReport,
} = require("../services/interviewAiService");
const {
  mapTypeToSection,
  markQuestionAsked,
  nextDifficultyFromScore,
  normalizeDifficulty,
  normalizeType,
  selectNextQuestion,
} = require("../services/questionBankService");

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.userMessage = message;
  return error;
}

function clampQuestionCount(value) {
  const count = Number(value || 6);
  if (Number.isNaN(count)) return 6;
  return Math.max(3, Math.min(15, count));
}

function getQuestionMeta(order, totalQuestions) {
  // Real interview order: start conversational, move into CS fundamentals, finish with DSA.
  const safeTotal = Math.max(3, Number(totalQuestions) || 6);
  const hrCount = Math.max(1, Math.round(safeTotal * 0.25));
  const technicalCount = Math.max(1, Math.round(safeTotal * 0.45));
  const section =
    order <= hrCount ? "HR" : order <= hrCount + technicalCount ? "Technical" : "Coding";
  const difficulty = section === "HR" ? "Easy" : section === "Technical" ? "Medium" : "Hard";
  return { section, difficulty };
}

function getSessionQuestionMeta(session, difficultyOverride = "") {
  const type = normalizeType(session.interviewType || session.type);
  return {
    section: mapTypeToSection(type),
    difficulty: normalizeDifficulty(difficultyOverride || session.difficulty),
    type,
  };
}

function normalizeQuestionPayload(questionDoc, order, totalQuestions) {
  return {
    section: questionDoc.section || questionDoc.category || "HR",
    difficulty: questionDoc.difficulty || "Easy",
    question: questionDoc.prompt,
    expectedAnswer: questionDoc.expectedAnswer || "",
    timeLimitSeconds: questionDoc.timeLimitSeconds || 60,
    questionNumber: order,
    totalQuestions,
  };
}

exports.setupInterview = async (req, res, next) => {
  try {
    const payload = normalizeSetupPayload(req.body);
    if (!payload.role) throw createError("Role is required.", 400);

    let resumeText = String(req.body.resumeText || "").trim();
    if (req.file?.path) {
      try {
        resumeText = await parseResume(req.file.path);
      } finally {
        fs.rm(req.file.path, { force: true }, () => {});
      }
    }

    const interviewContext = await analyzeInterviewContext({
      resumeText,
      jobDescription: payload.jobDescription,
      role: payload.role,
    });

    const session = await InterviewSession.create({
      userId: req.auth.userId,
      role: payload.role,
      company: payload.company,
      experience: payload.experienceLevel,
      experienceLevel: payload.experienceLevel,
      type: payload.interviewType,
      interviewType: payload.interviewType,
      difficulty: payload.difficulty,
      resumeText,
      jobDescription: payload.jobDescription,
      interviewContext,
      questionCount: payload.questionCount,
      currentSection: "HR",
      status: "draft",
      lastActivityAt: new Date(),
    });

    res.status(201).json({
      setupId: session._id,
      session,
      interviewContext,
    });
  } catch (error) {
    if (req.file?.path) fs.rm(req.file.path, { force: true }, () => {});
    next(error);
  }
};

function normalizeEvaluationPayload(evaluation = {}) {
  return {
    score: Math.max(0, Math.min(10, Number(evaluation.score) || 0)),
    feedback: evaluation.summary || "",
    strengths: (evaluation.positives || []).slice(0, 2),
    improvements: (evaluation.improvementTips?.length
      ? evaluation.improvementTips
      : evaluation.missingPoints || []
    ).slice(0, 2),
    correctApproach: evaluation.idealAnswer || evaluation.improvedAnswer || "",
  };
}

function normalizeSetupPayload(body = {}) {
  return {
    role: String(body.role || "").trim(),
    company: String(body.company || body.companyName || "").trim(),
    experienceLevel: String(
      body.experienceLevel || body.level || "Fresher"
    ).trim(),
    interviewType: String(
      body.interviewType || body.type || body.section || "HR"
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
    finalFeedback: report || session.finalFeedback || null,
    score: session.score ?? session.overallScore ?? report?.overallScore ?? null,
  };
}

async function createAndAttachQuestion({
  session,
  order,
  askedQuestions = [],
  answerContext = "",
  difficultyOverride = "",
}) {
  const meta = getSessionQuestionMeta(session, difficultyOverride);
  const bankQuestion = await selectNextQuestion({
    session,
    difficulty: meta.difficulty,
  });

  if (!bankQuestion) {
    throw createError(
      "No unused question is available for this company, role, type, and difficulty. Please change filters or add more questions to the question bank.",
      404
    );
  }

  const questionDoc = await InterviewQuestion.create({
    sessionId: session._id,
    userId: session.userId,
    order,
    questionBankId: bankQuestion._id,
    prompt: bankQuestion.question,
    questionText: bankQuestion.question,
    section: meta.section,
    questionType: bankQuestion.type || meta.type,
    category: bankQuestion.type || meta.type,
    difficulty: bankQuestion.difficulty || meta.difficulty,
    expectedAnswer: bankQuestion.expectedAnswer || "",
    timeLimitSeconds: meta.section === "Coding" ? 120 : meta.section === "Technical" ? 90 : 60,
    expectedPoints: bankQuestion.expectedAnswer ? [bankQuestion.expectedAnswer] : [],
    followUpQuestion: "",
    followUpReason: answerContext
      ? "Selected from the MongoDB question bank after evaluating the previous answer."
      : "Selected from the MongoDB question bank.",
    tags: bankQuestion.tags || [],
  });

  await markQuestionAsked({
    session,
    questionBank: bankQuestion,
    interviewQuestionId: questionDoc._id,
  });

  session.currentQuestionId = questionDoc._id;
  session.currentQuestionIndex = order - 1;
  session.currentSection = questionDoc.section;
  session.difficulty = questionDoc.difficulty;
  session.questionIds.push(questionDoc._id);
  session.questions.push(questionDoc.prompt);
  session.askedQuestions.push(questionDoc.prompt);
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

    let session = null;
    if (req.body.setupSessionId || req.body.setupId) {
      session = await InterviewSession.findOne({
        _id: req.body.setupSessionId || req.body.setupId,
        userId,
      });
      if (!session) throw createError("Interview setup session not found.", 404);
      session.status = "active";
      session.startedAt = new Date();
      session.lastActivityAt = new Date();
      await session.save();
    } else {
      session = await InterviewSession.create({
        userId,
        role: payload.role,
        company: payload.company,
        experience: payload.experienceLevel,
        experienceLevel: payload.experienceLevel,
        type: payload.interviewType,
        interviewType: payload.interviewType,
        difficulty: payload.difficulty,
        jobDescription: payload.jobDescription,
        questionCount: payload.questionCount,
        status: "active",
        startedAt: new Date(),
        lastActivityAt: new Date(),
      });
    }

    const firstQuestion = await createAndAttachQuestion({
      session,
      order: 1,
      askedQuestions: [],
    });

    res.status(201).json({
      sessionId: session._id,
      question: firstQuestion.prompt,
      nextQuestion: normalizeQuestionPayload(firstQuestion, 1, session.questionCount),
      currentSection: firstQuestion.section,
      questionId: firstQuestion._id,
      questionNumber: 1,
      totalQuestions: session.questionCount,
      shouldEndInterview: false,
      session,
    });
  } catch (error) {
    next(error);
  }
};

exports.createSession = exports.startInterview;

exports.getQuestion = async (req, res, next) => {
  if (Object.prototype.hasOwnProperty.call(req.body || {}, "previousAnswer")) {
    const previousAnswer = String(req.body.previousAnswer || "").toLowerCase();
    let nextQuestion = "";
    let feedback = "";
    let prediction = "";

    if (previousAnswer.includes("mongodb")) {
      nextQuestion = "How does indexing improve MongoDB performance?";
      feedback = "Good database understanding detected.";
      prediction = "Moderate to High Hiring Probability";
    } else if (previousAnswer.includes("react")) {
      nextQuestion = "Explain React Virtual DOM.";
      feedback = "Frontend concepts are good.";
      prediction = "Good Frontend Potential";
    } else {
      nextQuestion = "Explain what database schema means.";
      feedback = "Try adding more technical keywords.";
      prediction = "Need More Practice";
    }

    return res.json({ nextQuestion, feedback, prediction });
  }

  req.params.sessionId = req.params.sessionId || req.body.sessionId;
  return exports.getNextQuestion(req, res, next);
};

exports.getSessions = async (req, res, next) => {
  try {
    const sessions = await InterviewSession.find({ userId: req.auth.userId })
      .sort({ updatedAt: -1 })
      .lean();

    res.json({
      sessions: sessions.map((session) => ({
        ...session,
        experience: session.experience || session.experienceLevel,
        type: session.type || session.interviewType,
        score: session.score ?? session.overallScore,
      })),
    });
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
      askedQuestions: session.askedQuestions?.length
        ? session.askedQuestions
        : askedQuestions.map((item) => item.prompt),
    });

    res.json({
      question: nextQuestion.prompt,
      nextQuestion: normalizeQuestionPayload(nextQuestion, nextQuestion.order, session.questionCount),
      questionId: nextQuestion._id,
      questionNumber: nextQuestion.order,
      totalQuestions: session.questionCount,
      currentSection: nextQuestion.section,
      shouldEndInterview: false,
    });
  } catch (error) {
    next(error);
  }
};

exports.submitAnswer = async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId || req.body.sessionId;
    const code = String(req.body.code || "").trim();
    const language = String(req.body.language || "").trim();
    const answerText = String(req.body.answer || req.body.answerText || code || "").trim();
    const inputMethod = req.body.inputMethod === "voice" ? "voice" : "text";
    const timeTakenSeconds = Math.max(0, Number(req.body.timeTakenSeconds || 0) || 0);
    const confidenceScore =
      req.body.confidenceScore === undefined || req.body.confidenceScore === null
        ? null
        : Math.max(0, Math.min(100, Number(req.body.confidenceScore) || 0));
    const proctoring = {
      tabSwitches: Math.max(0, Number(req.body.proctoring?.tabSwitches || 0) || 0),
      cameraEnabled: req.body.proctoring?.cameraEnabled !== false,
      micEnabled: req.body.proctoring?.micEnabled !== false,
      warnings: Array.isArray(req.body.proctoring?.warnings)
        ? req.body.proctoring.warnings.map((item) => String(item).trim()).filter(Boolean)
        : [],
    };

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
      company: session.company,
      experienceLevel: session.experienceLevel,
      interviewType: session.interviewType,
      difficulty: questionDoc.difficulty || session.difficulty,
      section: questionDoc.section || session.currentSection,
      question: questionDoc.prompt,
      answer: answerText,
    });

    const answerDoc = await InterviewAnswer.create({
      sessionId: session._id,
      questionId: questionDoc._id,
      userId: req.auth.userId,
      answerText,
      code,
      language,
      inputMethod,
      timeTakenSeconds,
      confidenceScore,
      proctoring,
      evaluation,
      answeredAt: new Date(),
    });

    session.answerIds.push(answerDoc._id);
    session.answers.push(answerDoc.answerText);
    session.evaluations.push(evaluation);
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
        company: session.company,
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
            correctness: linkedAnswer?.evaluation?.correctness || null,
            summary: linkedAnswer?.evaluation?.summary || "",
            positives: linkedAnswer?.evaluation?.positives || [],
            missingPoints: linkedAnswer?.evaluation?.missingPoints || [],
            idealAnswer: linkedAnswer?.evaluation?.idealAnswer || "",
            timeTakenSeconds: linkedAnswer?.timeTakenSeconds || 0,
            confidenceScore: linkedAnswer?.confidenceScore ?? linkedAnswer?.evaluation?.confidence ?? null,
          };
        }),
      });

      session.reportId = report._id;
      session.overallScore = finalReportData.overallScore || null;
      session.score = finalReportData.overallScore || null;
      session.finalReport = finalReportData;
      session.finalFeedback = {
        overallScore: finalReportData.overallScore || 0,
        communication: finalReportData.categoryScores?.communicationQuality || 0,
        correctness: finalReportData.categoryScores?.correctness || 0,
        technicalKnowledge: finalReportData.categoryScores?.technicalDepth || 0,
        confidence: finalReportData.categoryScores?.confidence || 0,
        strengths: finalReportData.strengths || [],
        weaknesses: finalReportData.weaknesses || [],
        improvementTips: finalReportData.recommendations || [],
        finalVerdict: finalReportData.readinessVerdict || finalReportData.summary || "",
      };
      session.status = "completed";
      session.completedAt = new Date();
      session.currentQuestionId = null;
      await session.save();

      return res.json({
        answerId: answerDoc._id,
        evaluation: normalizeEvaluationPayload(evaluation),
        feedback: evaluation.summary,
        isCompleted: true,
        nextQuestion: null,
        shouldEndInterview: true,
        report,
      });
    }

    const adaptiveDifficulty = nextDifficultyFromScore(
      questionDoc.difficulty || session.difficulty,
      evaluation.score
    );

    const nextQuestion = await createAndAttachQuestion({
      session,
      order: nextOrder,
      askedQuestions: session.askedQuestions.length
        ? session.askedQuestions
        : allQuestions.map((item) => item.prompt),
      difficultyOverride: adaptiveDifficulty,
      answerContext: `Question: ${questionDoc.prompt}
Candidate answer: ${answerText}
Evaluation summary: ${evaluation.summary || ""}
Missing points: ${(evaluation.missingPoints || []).join("; ")}
Improvement tips: ${(evaluation.improvementTips || []).join("; ")}`,
    });

    await session.save();

    res.json({
      answerId: answerDoc._id,
      evaluation: normalizeEvaluationPayload(evaluation),
      feedback: evaluation.summary,
      nextQuestion: normalizeQuestionPayload(nextQuestion, nextQuestion.order, session.questionCount),
      questionId: nextQuestion._id,
      questionNumber: nextQuestion.order,
      totalQuestions: session.questionCount,
      currentSection: nextQuestion.section,
      shouldEndInterview: false,
      isCompleted: false,
    });
  } catch (error) {
    next(error);
  }
};

exports.evaluate = exports.submitAnswer;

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

exports.getLatestReport = async (req, res, next) => {
  try {
    const latestSession = await InterviewSession.findOne({
      userId: req.auth.userId,
      reportId: { $ne: null },
    })
      .sort({ completedAt: -1, updatedAt: -1 })
      .lean();

    if (!latestSession) {
      return res.json({});
    }

    const report = await InterviewReport.findOne({
      sessionId: latestSession._id,
      userId: req.auth.userId,
    });

    res.json(report || {});
  } catch (error) {
    next(error);
  }
};

exports.endSession = async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId || req.body.sessionId;
    const session = await InterviewSession.findOne({
      _id: sessionId,
      userId: req.auth.userId,
    });

    if (!session) {
      throw createError("Interview session not found.", 404);
    }

    const existingReport = await InterviewReport.findOne({
      sessionId: session._id,
      userId: req.auth.userId,
    });

    if (existingReport) {
      session.status = "completed";
      session.completedAt = session.completedAt || new Date();
      session.endedAt = session.completedAt;
      await session.save();
      return res.json({ session, report: existingReport, isCompleted: true });
    }

    const [allQuestions, allAnswers] = await Promise.all([
      InterviewQuestion.find({ sessionId: session._id }).sort({ order: 1 }).lean(),
      InterviewAnswer.find({ sessionId: session._id }).sort({ createdAt: 1 }).lean(),
    ]);

    const finalReportData = await generateFinalReport({
      role: session.role,
      company: session.company,
      experienceLevel: session.experienceLevel,
      interviewType: session.interviewType,
      difficulty: session.difficulty,
      questions: allQuestions.map((item) => item.prompt),
      answers: allAnswers.map((item) => item.answerText || item.code || "No answer"),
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
      personalizedImprovementRoadmap: finalReportData.personalizedImprovementRoadmap,
      summary: finalReportData.summary,
      questionAnalyses: allQuestions.map((question, index) => {
        const linkedAnswer = allAnswers[index];
        return {
          questionId: question._id,
          question: question.prompt,
          answer: linkedAnswer?.answerText || linkedAnswer?.code || "",
          score: linkedAnswer?.evaluation?.score || null,
          correctness: linkedAnswer?.evaluation?.correctness || null,
          summary: linkedAnswer?.evaluation?.summary || "",
          positives: linkedAnswer?.evaluation?.positives || [],
          missingPoints: linkedAnswer?.evaluation?.missingPoints || [],
          idealAnswer: linkedAnswer?.evaluation?.idealAnswer || "",
          timeTakenSeconds: linkedAnswer?.timeTakenSeconds || 0,
          confidenceScore: linkedAnswer?.confidenceScore ?? linkedAnswer?.evaluation?.confidence ?? null,
        };
      }),
    });

    session.reportId = report._id;
    session.overallScore = finalReportData.overallScore || null;
    session.score = finalReportData.overallScore || null;
    session.finalReport = finalReportData;
    session.finalFeedback = {
      overallScore: finalReportData.overallScore || 0,
      communication: finalReportData.categoryScores?.communicationQuality || 0,
      correctness: finalReportData.categoryScores?.correctness || 0,
      technicalKnowledge: finalReportData.categoryScores?.technicalDepth || 0,
      problemSolving: finalReportData.categoryScores?.clarity || 0,
      confidence: finalReportData.categoryScores?.confidence || 0,
      strengths: finalReportData.strengths || [],
      weaknesses: finalReportData.weaknesses || [],
      mistakes: finalReportData.repeatedMistakes || [],
      improvementTips: finalReportData.recommendations || [],
      finalVerdict: finalReportData.readinessVerdict || finalReportData.summary || "",
    };
    session.status = "completed";
    session.completedAt = new Date();
    session.endedAt = session.completedAt;
    session.currentQuestionId = null;
    await session.save();

    res.json({ session, report, isCompleted: true });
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
      AskedQuestion.deleteMany({ sessionId: session._id }),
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
