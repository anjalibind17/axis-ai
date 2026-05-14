function safeJsonPrompt(schemaDescription, taskInstruction) {
  return `${taskInstruction}

Return valid JSON only.
Schema:
${schemaDescription}`;
}

function buildQuestionPrompt({
  role,
  company,
  experienceLevel,
  interviewType,
  difficulty,
  section,
  jobDescription,
  resumeText,
  interviewContext,
  askedQuestions = [],
  answerContext = "",
  questionCount = 5,
  nextOrder = 1,
}) {
  const schema = `{
  "question": "string",
  "section": "HR | Technical | Coding",
  "category": "string",
  "difficulty": "Easy | Medium | Hard",
  "expectedAnswer": "string",
  "timeLimitSeconds": 60,
  "followUpReason": "string"
}`;

  return safeJsonPrompt(
    schema,
    `You are an expert mock interviewer for a premium interview training platform.
Generate interview question ${nextOrder} of ${questionCount} for this candidate profile:
- Role: ${role}
- Target company: ${company || "General company interview"}
- Experience level: ${experienceLevel}
- Interview type: ${interviewType}
- Current section: ${section}
- Difficulty: ${difficulty}
- Optional job description: ${jobDescription || "Not provided"}
- Resume context: ${resumeText ? String(resumeText).slice(0, 3500) : "Not provided"}
- Candidate skills: ${(interviewContext?.candidateSkills || []).join(", ") || "Unknown"}
- Candidate projects: ${(interviewContext?.projects || []).join("; ") || "Unknown"}
- JD required skills: ${(interviewContext?.requiredSkills || []).join(", ") || "Unknown"}
- Missing skills to probe: ${(interviewContext?.missingSkills || []).join(", ") || "Unknown"}
- Important topics to ask: ${(interviewContext?.importantTopics || []).join(", ") || "Unknown"}

Already asked questions:
${askedQuestions.length ? askedQuestions.map((item, index) => `${index + 1}. ${item}`).join("\n") : "None"}

Latest answer context:
${answerContext || "No previous answer yet"}

Rules:
- Ask one strong, non-repetitive interview question.
- Never repeat or rephrase any previously asked question.
- Ask only one question at a time.
- Make it specific to the role, company, current section, and difficulty.
- Use candidate resume and job description to personalize questions.
- If section is HR, ask introduction, behavioral, motivation, communication, strengths/weaknesses, culture-fit, conflict, teamwork, or career-goal questions.
- If section is Technical, ask CS fundamentals such as DBMS, OS, OOP, CN, SQL, system design basics, web/API fundamentals, projects, or debugging.
- If section is Coding, ask DSA/problem-solving questions. Keep it verbal or pseudocode-friendly unless code is explicitly requested.
- For company-specific interviews, match the target company's typical bar, culture, and role expectations without claiming private hiring data.
- For resume-based interviews, use the optional job description/resume context heavily.
- If the latest answer is strong or partially correct, ask a meaningful follow-up that goes deeper into the same concept or trade-off.
- If the latest answer says they do not know, skipped, or is too weak to continue, move to a fresh relevant question instead of forcing the same topic.
- Use the latest answer context to decide whether the next question should be a follow-up or a new question.
- Avoid repeating previous questions.
- Keep the question concise but professional.
- In followUpReason, briefly explain why this next question was selected.`
  );
}

function buildAnswerEvaluationPrompt({
  role,
  company,
  experienceLevel,
  interviewType,
  difficulty,
  section,
  question,
  answer,
}) {
  const schema = `{
  "score": 8,
  "correctness": 8,
  "confidence": 7,
  "clarity": 8,
  "technicalDepth": 8,
  "communicationQuality": 8,
  "feedback": "string",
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
- Target company: ${company || "General company interview"}
- Experience level: ${experienceLevel}
- Interview type: ${interviewType}
- Current section: ${section}
- Difficulty: ${difficulty}

Question:
${question}

Candidate answer:
${answer}

Evaluate the answer strictly but fairly.
- Score each numeric field from 0 to 10.
- correctness should measure factual and technical accuracy.
- For HR, correctness should mean relevance, honesty, structure, self-awareness, and interview maturity.
- For Technical, correctness should mean technical accuracy, depth, examples, trade-offs, and edge-case awareness.
- For Coding, correctness should mean problem-solving approach, complexity, edge cases, and algorithmic clarity.
- Provide concise, useful positives and missing points.
- If the candidate says they do not know, skipped, or gives no useful answer, score low and clearly state what concept was missed.
- feedback should be short, direct, and interview-coach style.
- improvedAnswer should rewrite the candidate's answer better.
- idealAnswer should be a strong sample answer.`
  );
}

function buildFinalReportPrompt({
  role,
  company,
  experienceLevel,
  interviewType,
  difficulty,
  questions,
  answers,
}) {
  const schema = `{
  "overallScore": 82,
  "categoryScores": {
    "confidence": 78,
    "correctness": 82,
    "clarity": 84,
    "technicalDepth": 80,
    "communicationQuality": 86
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
- Target company: ${company || "General company interview"}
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

Create a realistic final report with strong coaching insights.
- Explain what was correct.
- Explain what was wrong or weak.
- Explain what important points were missed.
- Give specific improvement tips for the role.`
  );
}

module.exports = {
  buildQuestionPrompt,
  buildAnswerEvaluationPrompt,
  buildFinalReportPrompt,
};
