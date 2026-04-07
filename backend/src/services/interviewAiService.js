const { generateText } = require("./geminiService");
const {
  buildQuestionPrompt,
  buildAnswerEvaluationPrompt,
  buildFinalReportPrompt,
} = require("./interviewPromptService");

function parseJsonObject(text) {
  const value = String(text || "");
  const first = value.indexOf("{");
  const last = value.lastIndexOf("}");

  if (first === -1 || last === -1) {
    throw new Error("Model did not return valid JSON");
  }

  return JSON.parse(value.slice(first, last + 1));
}

function normalizeStringArray(value, fallback = []) {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : fallback;
}

function fallbackQuestion({
  role,
  experienceLevel,
  interviewType,
  difficulty,
  nextOrder,
}) {
  return {
    question: `Question ${nextOrder}: Walk me through a ${difficulty.toLowerCase()} ${interviewType.toLowerCase()} scenario for a ${experienceLevel} ${role}, including your approach and trade-offs.`,
    category: interviewType,
    difficulty,
    followUpReason: "Fallback question generated because AI response was unavailable.",
  };
}

async function generateQuestion(input) {
  try {
    const prompt = buildQuestionPrompt(input);
    const parsed = parseJsonObject(await generateText(prompt));

    return {
      question: String(parsed.question || "").trim() || fallbackQuestion(input).question,
      category: String(parsed.category || input.interviewType || "").trim(),
      difficulty: String(parsed.difficulty || input.difficulty || "").trim(),
      followUpReason: String(parsed.followUpReason || "").trim(),
    };
  } catch (_error) {
    return fallbackQuestion(input);
  }
}

async function evaluateAnswer(input) {
  try {
    const prompt = buildAnswerEvaluationPrompt(input);
    const parsed = parseJsonObject(await generateText(prompt));

    return {
      score: Number(parsed.score) || 0,
      confidence: Number(parsed.confidence) || 0,
      clarity: Number(parsed.clarity) || 0,
      technicalDepth: Number(parsed.technicalDepth) || 0,
      communicationQuality: Number(parsed.communicationQuality) || 0,
      summary: String(parsed.summary || "").trim(),
      positives: normalizeStringArray(parsed.positives, [
        "Your answer addressed the question directly.",
      ]),
      missingPoints: normalizeStringArray(parsed.missingPoints, [
        "Add more concrete examples and measurable outcomes.",
      ]),
      improvementTips: normalizeStringArray(parsed.improvementTips, [
        "Use a clearer structure: context, action, result.",
      ]),
      improvedAnswer: String(parsed.improvedAnswer || "").trim(),
      idealAnswer: String(parsed.idealAnswer || "").trim(),
    };
  } catch (_error) {
    return {
      score: 6,
      confidence: 6,
      clarity: 6,
      technicalDepth: 6,
      communicationQuality: 6,
      summary: "Your answer has a workable base, but it needs clearer structure and stronger specifics.",
      positives: ["You made an attempt to answer the full question."],
      missingPoints: ["Include more concrete examples, metrics, and technical reasoning."],
      improvementTips: ["Use a structured answer with context, action, and result."],
      improvedAnswer: input.answer,
      idealAnswer: "A stronger answer would include a relevant example, technical depth, trade-offs, and a clear outcome.",
    };
  }
}

async function generateFinalReport(input) {
  try {
    const prompt = buildFinalReportPrompt(input);
    const parsed = parseJsonObject(await generateText(prompt));

    return {
      overallScore: Number(parsed.overallScore) || 0,
      categoryScores: {
        confidence: Number(parsed.categoryScores?.confidence) || 0,
        clarity: Number(parsed.categoryScores?.clarity) || 0,
        technicalDepth: Number(parsed.categoryScores?.technicalDepth) || 0,
        communicationQuality: Number(parsed.categoryScores?.communicationQuality) || 0,
      },
      summary: String(parsed.summary || "").trim(),
      strengths: normalizeStringArray(parsed.strengths),
      weaknesses: normalizeStringArray(parsed.weaknesses),
      repeatedMistakes: normalizeStringArray(parsed.repeatedMistakes),
      recommendations: normalizeStringArray(parsed.recommendations),
      readinessVerdict: String(parsed.readinessVerdict || "").trim(),
      personalizedImprovementRoadmap: normalizeStringArray(
        parsed.personalizedImprovementRoadmap
      ),
    };
  } catch (_error) {
    return {
      overallScore: 6,
      categoryScores: {
        confidence: 6,
        clarity: 6,
        technicalDepth: 6,
        communicationQuality: 6,
      },
      summary:
        "The interview shows baseline readiness, but the candidate should improve specificity, structure, and technical depth before real interviews.",
      strengths: ["Consistent participation across the interview."],
      weaknesses: ["Answers need more depth and concrete evidence."],
      repeatedMistakes: ["Generic phrasing without enough examples."],
      recommendations: ["Practice structured answers and role-specific scenarios."],
      readinessVerdict: "Needs more practice before high-stakes interviews.",
      personalizedImprovementRoadmap: [
        "Practice one mock interview daily for your role.",
        "Review ideal answers and rewrite your own answers.",
        "Focus on measurable impact and decision-making in each response.",
      ],
    };
  }
}

module.exports = {
  generateQuestion,
  evaluateAnswer,
  generateFinalReport,
};
