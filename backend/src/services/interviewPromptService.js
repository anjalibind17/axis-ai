function safeJsonPrompt(schemaDescription, taskInstruction) {
  return `${taskInstruction}

Return valid JSON only.
Schema:
${schemaDescription}`;
}

function buildQuestionPrompt({
  role,
  experienceLevel,
  interviewType,
  difficulty,
  jobDescription,
  askedQuestions = [],
  answerContext = "",
  questionCount = 5,
  nextOrder = 1,
}) {
  const schema = `{
  "question": "string",
  "category": "string",
  "difficulty": "string",
  "followUpReason": "string"
}`;

  return safeJsonPrompt(
    schema,
    `You are an expert mock interviewer for a premium interview training platform.
Generate interview question ${nextOrder} of ${questionCount} for this candidate profile:
- Role: ${role}
- Experience level: ${experienceLevel}
- Interview type: ${interviewType}
- Difficulty: ${difficulty}
- Optional job description: ${jobDescription || "Not provided"}

Already asked questions:
${askedQuestions.length ? askedQuestions.map((item, index) => `${index + 1}. ${item}`).join("\n") : "None"}

Latest answer context:
${answerContext || "No previous answer yet"}

Rules:
- Ask one strong, non-repetitive interview question.
- Make it specific to the role and interview type.
- Use the latest answer context to create a meaningful follow-up when helpful.
- Avoid repeating previous questions.
- Keep the question concise but professional.`
  );
}

function buildAnswerEvaluationPrompt({
  role,
  experienceLevel,
  interviewType,
  difficulty,
  question,
  answer,
}) {
  const schema = `{
  "score": 8,
  "confidence": 8,
  "clarity": 8,
  "technicalDepth": 8,
  "communicationQuality": 8,
  "summary": "string",
  "positives": ["string"],
  "missingPoints": ["string"],
  "improvementTips": ["string"],
  "improvedAnswer": "string",
  "idealAnswer": "string"
}`;

  return safeJsonPrompt(
    schema,
    `You are evaluating a mock interview answer.
Candidate profile:
- Role: ${role}
- Experience level: ${experienceLevel}
- Interview type: ${interviewType}
- Difficulty: ${difficulty}

Question:
${question}

Candidate answer:
${answer}

Evaluate the answer strictly but fairly.
- Score each numeric field out of 10.
- Provide concise, useful positives and missing points.
- improvedAnswer should rewrite the candidate's answer better.
- idealAnswer should be a strong sample answer.`
  );
}

function buildFinalReportPrompt({
  role,
  experienceLevel,
  interviewType,
  difficulty,
  questions,
  answers,
}) {
  const schema = `{
  "overallScore": 8,
  "categoryScores": {
    "confidence": 8,
    "clarity": 8,
    "technicalDepth": 8,
    "communicationQuality": 8
  },
  "summary": "string",
  "strengths": ["string"],
  "weaknesses": ["string"],
  "repeatedMistakes": ["string"],
  "recommendations": ["string"],
  "readinessVerdict": "string",
  "personalizedImprovementRoadmap": ["string"]
}`;

  return safeJsonPrompt(
    schema,
    `You are creating a final interview report.
Candidate profile:
- Role: ${role}
- Experience level: ${experienceLevel}
- Interview type: ${interviewType}
- Difficulty: ${difficulty}

Interview transcript:
${questions
  .map(
    (question, index) =>
      `Question ${index + 1}: ${question}\nAnswer ${index + 1}: ${answers[index] || "No answer"}`
  )
  .join("\n\n")}

Create a realistic final report with strong coaching insights.`
  );
}

module.exports = {
  buildQuestionPrompt,
  buildAnswerEvaluationPrompt,
  buildFinalReportPrompt,
};
