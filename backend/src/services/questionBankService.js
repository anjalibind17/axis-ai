const QuestionBank = require("../models/QuestionBank");
const AskedQuestion = require("../models/AskedQuestion");
const seedQuestions = require("../data/interviewQuestionSeed");

let seedPromise = null;

function normalizeCompany(company = "") {
  const value = String(company || "").trim();
  return value || "General";
}

function normalizeRole(role = "") {
  const value = String(role || "").toLowerCase();
  if (value.includes("hr")) return "HR";
  if (value.includes("analyst")) return "Analyst";
  return "SDE";
}

function normalizeType(type = "") {
  const value = String(type || "").toLowerCase();
  if (value.includes("hr")) return "HR";
  if (value.includes("system")) return "System Design";
  if (value.includes("core") || value.includes("cs") || value.includes("technical")) return "Core CS";
  return "DSA";
}

function normalizeDifficulty(difficulty = "") {
  const value = String(difficulty || "").toLowerCase();
  if (value.includes("hard")) return "Hard";
  if (value.includes("medium")) return "Medium";
  return "Easy";
}

function mapTypeToSection(type = "") {
  const normalized = normalizeType(type);
  if (normalized === "HR") return "HR";
  if (normalized === "DSA") return "Coding";
  return "Technical";
}

function buildCaseInsensitiveExact(value) {
  return new RegExp(`^${String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
}

async function ensureQuestionBankSeeded() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const count = await QuestionBank.estimatedDocumentCount();
      if (count > 0) return;
      await QuestionBank.insertMany(seedQuestions, { ordered: false });
    })().catch((error) => {
      seedPromise = null;
      if (error?.code !== 11000) throw error;
    });
  }
  return seedPromise;
}

async function getAskedQuestionBankIds(sessionId) {
  const asked = await AskedQuestion.find({ sessionId }).select("questionBankId").lean();
  return asked.map((item) => item.questionBankId);
}

async function findRandomQuestion(filter) {
  const [question] = await QuestionBank.aggregate([
    { $match: filter },
    { $sample: { size: 1 } },
  ]);
  return question || null;
}

async function selectNextQuestion({ session, difficulty }) {
  await ensureQuestionBankSeeded();

  const askedIds = await getAskedQuestionBankIds(session._id);
  const company = normalizeCompany(session.company);
  const role = normalizeRole(session.role);
  const type = normalizeType(session.interviewType || session.type);
  const selectedDifficulty = normalizeDifficulty(difficulty || session.difficulty);
  const notAsked = { _id: { $nin: askedIds }, isActive: true };

  const attempts = [
    {
      ...notAsked,
      company: buildCaseInsensitiveExact(company),
      role,
      type,
      difficulty: selectedDifficulty,
    },
    {
      ...notAsked,
      company: buildCaseInsensitiveExact(company),
      type,
      difficulty: selectedDifficulty,
    },
    {
      ...notAsked,
      role,
      type,
      difficulty: selectedDifficulty,
    },
    {
      ...notAsked,
      company: buildCaseInsensitiveExact("General"),
      role,
      type,
      difficulty: selectedDifficulty,
    },
    {
      ...notAsked,
      type,
      difficulty: selectedDifficulty,
    },
    {
      ...notAsked,
      type,
    },
  ];

  for (const filter of attempts) {
    const question = await findRandomQuestion(filter);
    if (question) return question;
  }

  return null;
}

async function markQuestionAsked({ session, questionBank, interviewQuestionId }) {
  await AskedQuestion.updateOne(
    {
      sessionId: session._id,
      questionBankId: questionBank._id,
    },
    {
      $setOnInsert: {
        sessionId: session._id,
        questionBankId: questionBank._id,
        interviewQuestionId,
        userId: session.userId,
        questionText: questionBank.question,
      },
    },
    { upsert: true }
  );
}

function nextDifficultyFromScore(currentDifficulty, score) {
  const current = normalizeDifficulty(currentDifficulty);
  const value = Number(score);
  if (Number.isNaN(value)) return current;
  if (value >= 8 && current === "Easy") return "Medium";
  if (value >= 8 && current === "Medium") return "Hard";
  if (value <= 4 && current === "Hard") return "Medium";
  if (value <= 4 && current === "Medium") return "Easy";
  return current;
}

module.exports = {
  ensureQuestionBankSeeded,
  mapTypeToSection,
  markQuestionAsked,
  nextDifficultyFromScore,
  normalizeDifficulty,
  normalizeType,
  selectNextQuestion,
};
