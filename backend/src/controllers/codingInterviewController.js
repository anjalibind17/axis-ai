const CodingInterviewSession = require("../models/CodingInterviewSession");
const {
  generateCodingProblem,
  runCodeAgainstTests,
  evaluateCodingSubmission,
  generateFollowUp,
} = require("../services/codingInterviewService");

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.userMessage = message;
  return error;
}

const normalizeSetup = (body = {}) => ({
  company: String(body.company || "Amazon").trim(),
  role: String(body.role || "SDE-1").trim(),
  difficulty: String(body.difficulty || "Medium").trim(),
  topic: String(body.topic || "Array").trim(),
});

exports.start = async (req, res, next) => {
  try {
    const setup = normalizeSetup(req.body);
    const problem = await generateCodingProblem(setup);
    const session = await CodingInterviewSession.create({
      userId: req.auth.userId,
      ...setup,
      problem,
      language: "javascript",
      code: problem.starterCode?.javascript || "",
    });

    res.status(201).json({ sessionId: session._id, session, problem });
  } catch (error) {
    next(error);
  }
};

exports.run = async (req, res, next) => {
  try {
    const session = await CodingInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });
    if (!session) throw createError("Coding interview session not found.", 404);

    const code = String(req.body.code || session.code || "");
    const language = String(req.body.language || session.language || "javascript");
    const customInput = String(req.body.customInput || "");
    const runResults = await runCodeAgainstTests({ code, language, customInput, problem: session.problem });

    session.code = code;
    session.language = language;
    session.customInput = customInput;
    session.runResults = runResults;
    await session.save();

    res.json(runResults);
  } catch (error) {
    next(error);
  }
};

exports.followUp = async (req, res, next) => {
  try {
    const session = await CodingInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });
    if (!session) throw createError("Coding interview session not found.", 404);

    const question = await generateFollowUp({
      session,
      code: req.body.code || session.code,
      explanationAnswer: req.body.explanationAnswer || session.explanationAnswer,
    });
    session.followUps.push({ question });
    await session.save();

    res.json({ question, followUps: session.followUps });
  } catch (error) {
    next(error);
  }
};

exports.submit = async (req, res, next) => {
  try {
    const session = await CodingInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });
    if (!session) throw createError("Coding interview session not found.", 404);

    const code = String(req.body.code || session.code || "");
    const language = String(req.body.language || session.language || "javascript");
    const explanationAnswer = String(req.body.explanationAnswer || "").trim();
    const runResults = await runCodeAgainstTests({ code, language, customInput: "", problem: session.problem });
    const evaluation = await evaluateCodingSubmission({
      session,
      code,
      language,
      runResults,
      explanationAnswer,
    });

    const report = {
      overallScore: evaluation.score,
      codingScore: Math.round((evaluation.correctness + evaluation.optimization + evaluation.codeQuality) / 3),
      communicationScore: evaluation.communication,
      problemSolvingScore: Math.round((evaluation.correctness + evaluation.optimization) / 2),
      runResults,
      feedback: evaluation,
      idealSolution: evaluation.idealApproach,
      improvementRoadmap: evaluation.improvements,
      recommendedTopics: [...new Set([session.topic, ...(evaluation.weaknesses || []).slice(0, 3)])],
    };

    session.code = code;
    session.language = language;
    session.explanationAnswer = explanationAnswer;
    session.runResults = runResults;
    session.evaluation = evaluation;
    session.report = report;
    session.status = "completed";
    session.completedAt = new Date();
    await session.save();

    res.json({ sessionId: session._id, runResults, evaluation, report, isCompleted: true });
  } catch (error) {
    next(error);
  }
};

exports.finish = async (req, res, next) => {
  try {
    const session = await CodingInterviewSession.findOne({
      _id: req.body.sessionId || req.params.sessionId,
      userId: req.auth.userId,
    });
    if (!session) throw createError("Coding interview session not found.", 404);
    session.status = session.status === "completed" ? "completed" : "abandoned";
    session.completedAt = session.completedAt || new Date();
    await session.save();
    res.json({ session });
  } catch (error) {
    next(error);
  }
};

exports.history = async (req, res, next) => {
  try {
    const sessions = await CodingInterviewSession.find({ userId: req.auth.userId })
      .sort({ updatedAt: -1 })
      .select("company role difficulty topic status report.overallScore completedAt createdAt updatedAt")
      .lean();
    res.json({ sessions });
  } catch (error) {
    next(error);
  }
};

exports.report = async (req, res, next) => {
  try {
    const session = await CodingInterviewSession.findOne({
      _id: req.params.id || req.params.sessionId,
      userId: req.auth.userId,
    }).lean();
    if (!session) throw createError("Coding interview report not found.", 404);
    res.json({ session, report: session.report || {}, evaluation: session.evaluation || null });
  } catch (error) {
    next(error);
  }
};

exports.deleteSession = async (req, res, next) => {
  try {
    const session = await CodingInterviewSession.findOne({
      _id: req.params.id || req.params.sessionId,
      userId: req.auth.userId,
    });
    if (!session) throw createError("Coding interview session not found.", 404);
    await session.deleteOne();
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
