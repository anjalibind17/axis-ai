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

function safeText(value, maxLength = 6000) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function normalizeScore(value, fallback = 0) {
  const score = Number(value);
  if (Number.isNaN(score)) return fallback;
  return Math.max(0, Math.min(100, score <= 10 ? Math.round(score * 10) : Math.round(score)));
}

function normalizeScore10(value, fallback = 0) {
  const score = Number(value);
  if (Number.isNaN(score)) return fallback;
  return Math.max(0, Math.min(10, score > 10 ? Math.round(score / 10) : Math.round(score)));
}

const fallbackQuestionBank = {
  HR: [
    "Tell me about yourself and highlight the experience most relevant to this role.",
    "Why do you want to work for this company and this role?",
    "Describe a time you handled conflict or disagreement in a team.",
    "What is one weakness you are actively improving, and how are you working on it?",
    "Tell me about a time you took ownership beyond your assigned work.",
  ],
  Technical: [
    "Explain normalization in DBMS and when denormalization can be useful.",
    "What happens internally when you type a URL in the browser and press Enter?",
    "Compare process and thread, and explain one real use case for each.",
    "Explain indexes in databases and the trade-offs of adding too many indexes.",
    "Walk me through one technical project and the most important design decision you made.",
  ],
  Coding: [
    "Given an array, how would you find the first non-repeating element efficiently?",
    "How would you detect a cycle in a linked list, and why does the approach work?",
    "Given a string, how would you check if any permutation can form a palindrome?",
    "How would you find the shortest path in an unweighted graph?",
    "Given intervals, how would you merge all overlapping intervals?",
  ],
};

const companyQuestionBank = {
  tcs: {
    HR: [
      "Tell me about yourself and connect your background to why you want to join TCS.",
      "Are you comfortable relocating or working in different shifts if the project requires it?",
      "Why TCS, and what do you know about its service-based work culture?",
      "Tell me about a time you worked in a team and handled a disagreement professionally.",
      "If you are allocated to a technology you have not learned yet, how will you handle it?",
      "Are you comfortable working with global teams across different time zones?",
    ],
    Technical: [
      "Explain your final-year or main project, your role in it, and the most important technical decision you made.",
      "Explain OOP concepts with one real example from Java, C++, or Python.",
      "What are the different types of SQL joins, and when would you use INNER JOIN versus LEFT JOIN?",
      "Explain normalization in DBMS and when denormalization can be useful.",
      "What is the difference between process and thread? Give one practical use case for each.",
      "What is a semaphore, and where is it used in operating systems?",
      "Explain indexes in databases and the trade-off of creating too many indexes.",
      "Tell me what you know about SQL and write a simple query to fetch records using a condition.",
      "What is the difference between int, float, long, and double data types?",
      "Explain the difference between stack and queue with real-life examples.",
    ],
    Coding: [
      "How would you compress a string by replacing consecutive repeated characters with the character and count?",
      "How would you find the maximum subarray sum in an integer array?",
      "How would you reverse a number without converting it to a string?",
      "How would you find the length of the longest substring without repeating characters?",
      "How would you find the minimum steps to reduce a number to 1 if you can divide by 2, divide by 3, or subtract 1?",
      "How would you check whether a string is a palindrome?",
      "How would you find the first non-repeating element in an array?",
    ],
  },
  infosys: {
    HR: [
      "Tell me about yourself and why you want to join Infosys.",
      "Are you comfortable with training, relocation, and project-based allocation?",
      "Describe a situation where you learned a new technology quickly.",
    ],
    Technical: [
      "Explain OOP principles and give examples from your preferred programming language.",
      "Explain DBMS keys and the difference between primary key and foreign key.",
      "Walk me through your project architecture and your contribution.",
    ],
    Coding: [
      "How would you print Fibonacci numbers up to n?",
      "How would you find duplicates in an array efficiently?",
      "How would you check if two strings are anagrams?",
    ],
  },
  wipro: {
    HR: [
      "Tell me about yourself and why Wipro is a good fit for you.",
      "Are you comfortable with service agreements, relocation, and shift-based work?",
      "Describe a challenge you faced in academics or a project and how you handled it.",
    ],
    Technical: [
      "Explain your project and the database or backend logic used in it.",
      "What is the difference between C and Java?",
      "Explain SQL constraints with examples.",
    ],
    Coding: [
      "How would you reverse a string?",
      "How would you find the second largest element in an array?",
      "How would you count vowels and consonants in a string?",
    ],
  },
  accenture: {
    HR: [
      "Tell me about yourself and why Accenture.",
      "Describe a time you adapted to a change quickly.",
      "How would you handle a client requirement that changes late in the project?",
    ],
    Technical: [
      "Explain SDLC and where testing fits in.",
      "Explain REST API basics and common HTTP methods.",
      "Explain one project where you solved a practical problem.",
    ],
    Coding: [
      "How would you find whether a number is prime?",
      "How would you sort an array and remove duplicates?",
      "How would you find the frequency of characters in a string?",
    ],
  },
};

async function analyzeInterviewContext({ resumeText, jobDescription, role }) {
  const prompt = `Analyze this candidate profile for a PrepAI-style mock interview.

Role: ${role}
Resume text:
${safeText(resumeText, 9000) || "Not provided"}

Job description:
${safeText(jobDescription, 9000) || "Not provided"}

Return strict JSON only:
{
  "candidateSkills": ["string"],
  "projects": ["string"],
  "experience": "string",
  "targetRole": "string",
  "requiredSkills": ["string"],
  "missingSkills": ["string"],
  "importantTopics": ["string"]
}`;

  try {
    const parsed = parseJsonObject(await generateText(prompt));
    return {
      candidateSkills: normalizeStringArray(parsed.candidateSkills),
      projects: normalizeStringArray(parsed.projects),
      experience: String(parsed.experience || "").trim(),
      targetRole: String(parsed.targetRole || role || "").trim(),
      requiredSkills: normalizeStringArray(parsed.requiredSkills),
      missingSkills: normalizeStringArray(parsed.missingSkills),
      importantTopics: normalizeStringArray(parsed.importantTopics),
    };
  } catch (_error) {
    return {
      candidateSkills: [],
      projects: [],
      experience: resumeText ? "Resume uploaded and available for interview personalization." : "",
      targetRole: role || "",
      requiredSkills: [],
      missingSkills: [],
      importantTopics: ["HR readiness", "CS fundamentals", "DSA problem solving"],
    };
  }
}

function isSimilarQuestion(a, b) {
  const normalize = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3);
  const left = new Set(normalize(a));
  const right = normalize(b);
  if (!left.size || !right.length) return false;
  const overlap = right.filter((word) => left.has(word)).length;
  return overlap / Math.max(left.size, right.length) > 0.65;
}

function pickFallbackQuestion({ section = "HR", askedQuestions = [] }) {
  const bank = fallbackQuestionBank[section] || fallbackQuestionBank.HR;
  // Keep the fallback dynamic too: choose from unused questions instead of replaying the first item.
  const unusedQuestions = bank.filter((item) => !askedQuestions.some((asked) => isSimilarQuestion(asked, item)));
  const question =
    unusedQuestions[Math.floor(Math.random() * unusedQuestions.length)] ||
    `${section} follow-up: Share a different example that best demonstrates your readiness for this role.`;
  return question;
}

function normalizeCompanyKey(company) {
  const normalized = String(company || "").toLowerCase();
  if (normalized.includes("tcs") || normalized.includes("tata consultancy")) return "tcs";
  if (normalized.includes("infosys")) return "infosys";
  if (normalized.includes("wipro")) return "wipro";
  if (normalized.includes("accenture")) return "accenture";
  return "";
}

function pickCompanyQuestion({ company, section = "HR", askedQuestions = [] }) {
  const companyKey = normalizeCompanyKey(company);
  const bank = companyQuestionBank[companyKey]?.[section];
  if (!bank?.length) return "";
  const unusedQuestions = bank.filter((item) => !askedQuestions.some((asked) => isSimilarQuestion(asked, item)));
  const candidates = unusedQuestions.length ? unusedQuestions : bank;
  return candidates[Math.floor(Math.random() * candidates.length)] || "";
}

function fallbackQuestion({
  role,
  company,
  experienceLevel,
  difficulty,
  section = "HR",
  askedQuestions = [],
  nextOrder,
}) {
  const companyContext = company ? ` at ${company}` : "";
  const question =
    pickCompanyQuestion({ company, section, askedQuestions }) ||
    pickFallbackQuestion({ section, askedQuestions });
  return {
    question: question || `Question ${nextOrder}: Share a ${difficulty.toLowerCase()} ${section} example for a ${experienceLevel} ${role}${companyContext}.`,
    section,
    category: section,
    difficulty,
    expectedAnswer: `A strong answer should be specific to ${role}${companyContext}, structured, and include clear reasoning, examples, trade-offs, and outcomes where relevant.`,
    timeLimitSeconds: section === "Coding" ? 120 : 60,
    followUpReason: "Fallback question generated because AI response was unavailable.",
  };
}

async function generateQuestion(input) {
  const companyQuestion = pickCompanyQuestion({
    company: input.company,
    section: input.section,
    askedQuestions: input.askedQuestions || [],
  });

  if (companyQuestion && !String(input.answerContext || "").trim()) {
    const companyContext = input.company ? ` at ${input.company}` : "";
    return {
      question: companyQuestion,
      section: input.section,
      category: `${normalizeCompanyKey(input.company).toUpperCase()} ${input.section}`,
      difficulty: input.difficulty,
      expectedAnswer: `A strong answer should match common ${input.section} interview expectations${companyContext}, be specific, and include clear reasoning, examples, trade-offs, or outcomes where relevant.`,
      timeLimitSeconds: input.section === "Coding" ? 120 : 60,
      followUpReason: "Selected from the company-specific interview question bank.",
    };
  }

  try {
    let parsed = null;
    let question = "";

    // Give the model a second chance before falling back if it repeats session memory.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const prompt = buildQuestionPrompt({
        ...input,
        answerContext:
          attempt === 0
            ? input.answerContext
            : `${input.answerContext || ""}\nThe previous generated question was duplicate or empty. Generate a fresh, different question.`,
      });
      parsed = parseJsonObject(await generateText(prompt));
      question = String(parsed.question || "").trim();
      if (question && !(input.askedQuestions || []).some((asked) => isSimilarQuestion(asked, question))) {
        break;
      }
      question = "";
    }

    if (!question) {
      return fallbackQuestion(input);
    }

    return {
      question,
      section: String(parsed.section || input.section || "").trim(),
      category: String(parsed.category || input.interviewType || "").trim(),
      difficulty: String(parsed.difficulty || input.difficulty || "").trim(),
      expectedAnswer: String(parsed.expectedAnswer || "").trim(),
      timeLimitSeconds: Math.max(15, Math.min(600, Number(parsed.timeLimitSeconds || (input.section === "Coding" ? 120 : 60)))),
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
      score: normalizeScore10(parsed.score),
      correctness: normalizeScore10(parsed.correctness ?? parsed.technicalDepth),
      confidence: normalizeScore10(parsed.confidence),
      clarity: normalizeScore10(parsed.clarity),
      technicalDepth: normalizeScore10(parsed.technicalDepth),
      communicationQuality: normalizeScore10(parsed.communicationQuality),
      summary: String(parsed.feedback || parsed.summary || "").trim(),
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
      correctness: 6,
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
      overallScore: normalizeScore(parsed.overallScore),
      categoryScores: {
        confidence: normalizeScore(parsed.categoryScores?.confidence),
        correctness: normalizeScore(parsed.categoryScores?.correctness ?? parsed.categoryScores?.technicalDepth),
        clarity: normalizeScore(parsed.categoryScores?.clarity),
        technicalDepth: normalizeScore(parsed.categoryScores?.technicalDepth),
        communicationQuality: normalizeScore(parsed.categoryScores?.communicationQuality),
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
      overallScore: 60,
      categoryScores: {
        confidence: 60,
        correctness: 60,
        clarity: 60,
        technicalDepth: 60,
        communicationQuality: 60,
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
  analyzeInterviewContext,
  generateQuestion,
  evaluateAnswer,
  generateFinalReport,
};
