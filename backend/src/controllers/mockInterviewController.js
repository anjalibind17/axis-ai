const MockInterviewSession = require("../models/MockInterviewSession");
const { parseResume } = require("../services/resumeParserService");
const {
  evaluateInterviewAnswer,
  generateFinalReport,
  generateInterviewQuestion,
  normalizeDifficulty,
  normalizeSection,
} = require("../services/mockInterviewGeminiService");

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.userMessage = message;
  return error;
}

function normalizeRole(role = "") {
  return String(role || "SDE").trim();
}

function clampQuestionLimit(value) {
  const limit = Number(value || 5);
  if (Number.isNaN(limit)) return 5;
  return Math.max(1, Math.min(15, limit));
}

function pickResumeSignals(text = "") {
  const source = String(text || "");
  const skillCatalog = [
    "React",
    "Node.js",
    "Express",
    "MongoDB",
    "JavaScript",
    "TypeScript",
    "Python",
    "Java",
    "SQL",
    "AWS",
    "Docker",
    "Authentication",
    "REST API",
    "Redux",
    "Next.js",
  ];
  const lower = source.toLowerCase();
  const skills = skillCatalog.filter((skill) => lower.includes(skill.toLowerCase())).slice(0, 10);
  const projectLines = source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /project|built|developed|implemented|created/i.test(line))
    .slice(0, 5);

  return {
    skills,
    projects: projectLines,
    weakAreas: skills.length ? [] : ["Add clearer skills and project details to the resume."],
  };
}

function buildQuestionResponse(session) {
  return {
    sessionId: session._id,
    question: session.currentQuestion?.question || "",
    nextQuestion: session.currentQuestion || null,
    questionNumber: session.questions.length,
    totalQuestions: session.questionLimit,
    askedQuestions: session.askedQuestions,
    currentSection: session.section,
    difficulty: session.difficulty,
    isCompleted: session.status === "completed",
  };
}

async function createNextQuestion(session) {
  if (session.questions.length >= session.questionLimit) {
    return null;
  }

  const question = await generateInterviewQuestion({
    company: session.company,
    role: session.role,
    difficulty: session.difficulty,
    section: session.section,
    askedQuestions: session.askedQuestions,
    resumeContext: session.resumeContext,
    jobDescription: session.jobDescription,
  });

  session.currentQuestion = question;
  session.questions.push(question);
  session.askedQuestions.push(question.question);
  session.lastActivityAt = new Date();
  await session.save();
  return question;
}

exports.start = async (req, res, next) => {
  try {
    const company = String(req.body.company || "").trim();
    const role = normalizeRole(req.body.role);
    const difficulty = normalizeDifficulty(req.body.difficulty);
    const section = normalizeSection(req.body.section || req.body.interviewType);
    let resumeContext = undefined;

    if (!company) throw createError("Company name is required.", 400);

    if (req.file?.path) {
      const extractedText = await parseResume(req.file.path);
      resumeContext = {
        fileName: req.file.originalname,
        extractedText: extractedText.slice(0, 8000),
        ...pickResumeSignals(extractedText),
      };
    }

    const session = await MockInterviewSession.create({
      userId: req.auth.userId,
      company,
      role,
      difficulty,
      section,
      resumeContext,
      jobDescription: String(req.body.jobDescription || "").trim(),
      questionLimit: clampQuestionLimit(req.body.questionLimit || req.body.questionCount),
      status: "active",
      startedAt: new Date(),
      lastActivityAt: new Date(),
    });

    await createNextQuestion(session);
    res.status(201).json(buildQuestionResponse(session));
  } catch (error) {
    next(error);
  }
};

exports.nextQuestion = async (req, res, next) => {
  try {
    const session = await MockInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) throw createError("Mock interview session not found.", 404);
    if (session.status === "completed") {
      throw createError("This interview has already ended.", 400);
    }

    await createNextQuestion(session);
    res.json(buildQuestionResponse(session));
  } catch (error) {
    next(error);
  }
};

exports.answer = async (req, res, next) => {
  try {
    const session = await MockInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) throw createError("Mock interview session not found.", 404);
    if (session.status === "completed") {
      throw createError("This interview has already ended.", 400);
    }
    if (!session.currentQuestion?.question) {
      throw createError("No active question found for this session.", 400);
    }

    const answer = String(req.body.answer || req.body.answerText || "").trim();
    if (!answer) throw createError("Answer is required.", 400);

    const evaluation = await evaluateInterviewAnswer({
      question: session.currentQuestion.question,
      answer,
      expectedAnswerPoints: session.currentQuestion.expectedAnswerPoints,
    });

    const answerDoc = {
      question: session.currentQuestion.question,
      answer,
      expectedAnswerPoints: session.currentQuestion.expectedAnswerPoints || [],
      score: evaluation.score,
      communicationScore: evaluation.communicationScore,
      technicalAccuracyScore: evaluation.technicalAccuracyScore,
      confidenceScore: evaluation.confidenceScore,
      clarityScore: evaluation.clarityScore,
      grammarScore: evaluation.grammarScore,
      feedback: evaluation.feedback,
      clarityAnalysis: evaluation.clarityAnalysis,
      grammarFeedback: evaluation.grammarFeedback,
      strengths: evaluation.strengths,
      mistakes: evaluation.mistakes,
      improvements: evaluation.improvements,
      confidenceTips: evaluation.confidenceTips,
      idealAnswer: evaluation.idealAnswer,
      timeTakenSeconds: Math.max(0, Number(req.body.timeTakenSeconds || 0) || 0),
      inputMethod: req.body.inputMethod === "voice" ? "voice" : "text",
      answeredAt: new Date(),
    };

    session.answers.push(answerDoc);
    session.feedback.push(evaluation);
    session.scores.push(evaluation.score);

    if (evaluation.score >= 8 && session.difficulty === "Easy") session.difficulty = "Medium";
    else if (evaluation.score >= 8 && session.difficulty === "Medium") session.difficulty = "Hard";
    else if (evaluation.score <= 4 && session.difficulty === "Hard") session.difficulty = "Medium";
    else if (evaluation.score <= 4 && session.difficulty === "Medium") session.difficulty = "Easy";

    session.lastActivityAt = new Date();

    let nextQuestion = null;
    let finalReport = null;
    if (session.answers.length >= session.questionLimit) {
      finalReport = await generateFinalReport({ session });
      session.finalReport = finalReport;
      session.status = "completed";
      session.endedAt = new Date();
      session.currentQuestion = null;
      await session.save();
    } else {
      await session.save();
      nextQuestion = await createNextQuestion(session);
    }

    res.json({
      sessionId: session._id,
      evaluation,
      feedback: evaluation.feedback,
      nextQuestion,
      questionNumber: session.questions.length,
      totalQuestions: session.questionLimit,
      askedQuestions: session.askedQuestions,
      difficulty: session.difficulty,
      isCompleted: session.status === "completed",
      finalReport,
    });
  } catch (error) {
    next(error);
  }
};

exports.end = async (req, res, next) => {
  try {
    const session = await MockInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) throw createError("Mock interview session not found.", 404);

    if (!session.finalReport) {
      session.finalReport = await generateFinalReport({ session });
    }
    session.status = "completed";
    session.endedAt = session.endedAt || new Date();
    session.currentQuestion = null;
    await session.save();

    res.json({ sessionId: session._id, session, finalReport: session.finalReport, isCompleted: true });
  } catch (error) {
    next(error);
  }
};

exports.report = async (req, res, next) => {
  try {
    const session = await MockInterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.auth.userId,
    }).lean();

    if (!session) throw createError("Mock interview report not found.", 404);
    res.json({ session, report: session.finalReport || {} });
  } catch (error) {
    next(error);
  }
};

exports.history = async (req, res, next) => {
  try {
    const sessions = await MockInterviewSession.find({ userId: req.auth.userId })
      .sort({ updatedAt: -1 })
      .limit(20)
      .lean();
    res.json({ sessions });
  } catch (error) {
    next(error);
  }
};

exports.deleteSession = async (req, res, next) => {
  try {
    const session = await MockInterviewSession.findOne({
      _id: req.params.sessionId,
      userId: req.auth.userId,
    });

    if (!session) throw createError("Mock interview session not found.", 404);
    await session.deleteOne();
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
