const { generateText } = require("./geminiService");

function parseJsonObject(text) {
  const raw = String(text || "");
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("AI response did not contain valid JSON.");
  }
  return JSON.parse(raw.slice(start, end + 1));
}

function normalizeList(value, fallback = []) {
  return Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : fallback;
}

function normalizeDifficulty(value) {
  const text = String(value || "").toLowerCase();
  if (text.includes("hard")) return "Hard";
  if (text.includes("easy")) return "Easy";
  return "Medium";
}

function normalizeSection(value) {
  const text = String(value || "").toLowerCase();
  if (text.includes("dsa") || text.includes("coding")) return "DSA Round";
  if (text.includes("system")) return "System Design";
  if (text.includes("aptitude") || text.includes("quant") || text.includes("logical")) return "Aptitude Round";
  if (text.includes("behavior")) return "Behavioral Round";
  if (text.includes("core") || text.includes("cs") || text.includes("technical") || text === "tr") return "Technical Round";
  if (text.includes("system")) return "System Design";
  if (text.includes("manager") || text === "mr") return "MR";
  return "HR Round";
}

function isSimilarQuestion(left, right) {
  const tokenize = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3);
  const a = new Set(tokenize(left));
  const b = tokenize(right);
  if (!a.size || !b.length) return false;
  const overlap = b.filter((word) => a.has(word)).length;
  return overlap / Math.max(a.size, b.length) >= 0.65;
}

function normalizeQuestionPayload(payload, input) {
  const question = String(payload.question || "").trim();
  if (!question) throw new Error("AI did not return a question.");
  return {
    question,
    type: normalizeSection(payload.type || input.section),
    difficulty: normalizeDifficulty(payload.difficulty || input.difficulty),
    expectedAnswerPoints: normalizeList(payload.expectedAnswerPoints, [
      "Answer the question directly.",
      "Use clear reasoning and relevant examples.",
      "Mention trade-offs, edge cases, or measurable impact where applicable.",
    ]).slice(0, 6),
  };
}

function normalizeEvaluationPayload(payload) {
  const score = Math.max(0, Math.min(10, Number(payload.score) || 0));
  const score100 = score * 10;
  return {
    score,
    communicationScore: Math.max(0, Math.min(100, Number(payload.communicationScore) || score100)),
    technicalAccuracyScore: Math.max(0, Math.min(100, Number(payload.technicalAccuracyScore) || score100)),
    confidenceScore: Math.max(0, Math.min(100, Number(payload.confidenceScore) || score100)),
    clarityScore: Math.max(0, Math.min(100, Number(payload.clarityScore) || score100)),
    grammarScore: Math.max(0, Math.min(100, Number(payload.grammarScore) || score100)),
    feedback: String(payload.feedback || "").trim() || "Answer evaluated.",
    clarityAnalysis: String(payload.clarityAnalysis || "").trim() || "Keep the answer structured with a direct opening, supporting details, and a concise close.",
    grammarFeedback: String(payload.grammarFeedback || "").trim() || "Use short, precise sentences and avoid filler words.",
    strengths: normalizeList(payload.strengths, ["You attempted the question directly."]).slice(0, 2),
    mistakes: normalizeList(payload.mistakes, []).slice(0, 3),
    improvements: normalizeList(payload.improvements, ["Add more structure and specific details."]).slice(0, 3),
    confidenceTips: normalizeList(payload.confidenceTips, ["Use a calm opening line, then answer in a clear structure."]).slice(0, 3),
    idealAnswer: String(payload.idealAnswer || "").trim(),
  };
}

async function generateInterviewQuestion(input) {
  const basePrompt = `You are a professional AI interviewer. Generate one realistic interview question based on:
Company: ${input.company}
Role: ${input.role}
Difficulty: ${input.difficulty}
Section: ${input.section}
Job Description: ${input.jobDescription || "Not provided"}
Resume focus: ${input.resumeContext?.skills?.join(", ") || "Not provided"}
Projects: ${input.resumeContext?.projects?.join(" | ") || "Not provided"}

Rules:
- Ask only one question.
- Do not repeat these previous questions: ${(input.askedQuestions || []).join(" | ") || "None"}
- Question should match real company interview style.
- For product companies like Amazon/Microsoft/Google, focus more on DSA, problem solving, system design, behavioral questions.
- For service companies like TCS/Infosys/Wipro, focus on OOP, DBMS, OS, CN, projects, HR, managerial questions.
- If resume context is present, ask project-specific and stack-specific questions.
- Make it practical and interview-like, not academic filler.
- Return only JSON:
{
  "question": "",
  "type": "",
  "difficulty": "",
  "expectedAnswerPoints": []
}`;

  let lastQuestion = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const prompt =
      attempt === 0
        ? basePrompt
        : `${basePrompt}

The previous attempt repeated or was too similar. Generate a fresh different question.`;
    const parsed = normalizeQuestionPayload(parseJsonObject(await generateText(prompt)), input);
    lastQuestion = parsed;
    const repeated = (input.askedQuestions || []).some((asked) =>
      isSimilarQuestion(asked, parsed.question)
    );
    if (!repeated) return parsed;
  }

  throw new Error(
    `AI generated a repeated question: ${lastQuestion?.question || "unknown"}`
  );
}

async function evaluateInterviewAnswer({ question, answer, expectedAnswerPoints }) {
  const prompt = `Evaluate the user's answer like a real interviewer.

Question: ${question}
User Answer: ${answer}
Expected Points: ${(expectedAnswerPoints || []).join("; ") || "Not provided"}

Return JSON:
{
  "score": 0,
  "communicationScore": 0,
  "technicalAccuracyScore": 0,
  "confidenceScore": 0,
  "clarityScore": 0,
  "grammarScore": 0,
  "feedback": "",
  "clarityAnalysis": "",
  "grammarFeedback": "",
  "strengths": [],
  "mistakes": [],
  "improvements": [],
  "confidenceTips": [],
  "idealAnswer": ""
}`;

  return normalizeEvaluationPayload(parseJsonObject(await generateText(prompt)));
}

async function generateFinalReport({ session }) {
  const transcript = (session.answers || [])
    .map(
      (item, index) =>
        `Q${index + 1}: ${item.question}\nA${index + 1}: ${item.answer}\nScore: ${item.score}/10\nFeedback: ${item.feedback}`
    )
    .join("\n\n");

  const prompt = `You are a senior interview coach. Create a final mock interview report.

Company: ${session.company}
Role: ${session.role}
Difficulty: ${session.difficulty}
Section: ${session.section}

Transcript:
${transcript || "No answers submitted."}

Return only JSON:
{
  "overallScore": 0,
  "summary": "",
  "strongAreas": [],
  "weakAreas": [],
  "recommendedPreparationTopics": [],
  "readinessVerdict": ""
}`;

  const parsed = parseJsonObject(await generateText(prompt));
  return {
    overallScore: Math.max(0, Math.min(100, Number(parsed.overallScore) || 0)),
    summary: String(parsed.summary || "").trim(),
    strongAreas: normalizeList(parsed.strongAreas),
    weakAreas: normalizeList(parsed.weakAreas),
    recommendedPreparationTopics: normalizeList(parsed.recommendedPreparationTopics),
    readinessVerdict: String(parsed.readinessVerdict || "").trim(),
  };
}

module.exports = {
  generateFinalReport,
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  normalizeDifficulty,
  normalizeSection,
};
