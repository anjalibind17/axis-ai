const fs = require("fs");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const ResumeReport = require("../models/ResumeReport");
const { generateText } = require("../services/geminiService");

const extractJson = (text) => {
  const cleaned = text.replace(/```json|```/g, "").trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1) {
    throw new Error("No valid JSON found in AI response");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
};

const clampScore = (value, fallback = 0) => {
  const score = Number(value);
  if (!Number.isFinite(score)) return fallback;
  return Math.max(0, Math.min(100, Math.round(score)));
};

const ensureArray = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value) return [];
  return [value];
};

const shortenSuggestion = (text, maxLength = 120) => {
  if (!text) return "";

  const cleaned = String(text).replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;

  return `${cleaned.slice(0, maxLength - 3).trim()}...`;
};

const normalizeTip = (tip, fallbackType = "improve") => {
  if (typeof tip === "string") {
    return {
      type: fallbackType,
      tip: shortenSuggestion(tip, 70),
      explanation: tip,
    };
  }

  return {
    type: tip?.type === "good" ? "good" : fallbackType,
    tip: shortenSuggestion(tip?.tip || tip?.title || tip?.suggestion || "", 70),
    explanation: String(tip?.explanation || tip?.description || tip?.suggestion || "").trim(),
  };
};

const getCategory = (parsed, key) => ({
  score: clampScore(parsed?.[key]?.score, 0),
  tips: ensureArray(parsed?.[key]?.tips).map((tip) => normalizeTip(tip)),
});

const collectTips = (categories, type) =>
  categories
    .flatMap((category) => category.tips || [])
    .filter((tip) => !type || tip.type === type)
    .map((tip) =>
      shortenSuggestion(
        tip.explanation ? `${tip.tip}: ${tip.explanation}` : tip.tip,
        140
      )
    )
    .filter(Boolean);

const buildImprovements = (categoryMap) =>
  Object.entries(categoryMap)
    .flatMap(([category, value]) =>
      ensureArray(value.tips)
        .map((tip) => normalizeTip(tip))
        .filter((tip) => tip.type === "improve")
        .map((tip) => ({
          priority: value.score < 50 ? "high" : value.score < 75 ? "medium" : "low",
          category,
          suggestion: shortenSuggestion(
            tip.explanation ? `${tip.tip}: ${tip.explanation}` : tip.tip,
            140
          ),
        }))
    )
    .filter((item) => item.suggestion);

const buildResumeExcerpt = (text, maxLength = 2200) => {
  if (!text) return "";

  return String(text)
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
};

const extractResumeText = async (file) => {
  const filePath = file.path;
  const mimeType = file.mimetype;
  const originalName = file.originalname.toLowerCase();

  if (mimeType === "text/plain" || originalName.endsWith(".txt")) {
    return fs.readFileSync(filePath, "utf-8");
  }

  if (mimeType === "application/pdf" || originalName.endsWith(".pdf")) {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  }

  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    originalName.endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  throw new Error("Unsupported file type. Please upload PDF, DOCX, or TXT.");
};

const analyzeResume = async (req, res, next) => {
  let filePath = null;

  try {
    console.log("resume analyze route hit");
    console.log("req.file:", req.file);
    console.log("req.body:", req.body);
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Resume file is required",
      });
    }

    filePath = req.file.path;

    const resumeText = await extractResumeText(req.file);
    const jobRole = req.body.targetRole || req.body.jobTitle || "";
    const companyName = req.body.companyName || "";
    const jobDescription = req.body.jobDescription || req.body.targetJobDescription || "";

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({
        success: false,
        message: "Could not extract text from resume",
      });
    }

    const prompt = `
You are an expert in ATS (Applicant Tracking System), resume analysis, and career coaching.

Please analyze and rate this resume, then suggest how to improve it.
The rating can be low if the resume is weak. Be thorough and detailed.
Do not hesitate to give low scores when there is a lot to improve; the goal is to help the user improve.

If a job role or job description is provided, use it for more targeted feedback.
Company name: ${companyName || "Not provided"}
Job title or target role: ${jobRole || "Not provided"}
Job description: ${jobDescription || "Not provided"}

Return ONLY a valid JSON object using this exact structure:
{
  "overallScore": 0,
  "ATS": {
    "score": 0,
    "tips": [
      {
        "type": "good",
        "tip": "",
        "explanation": ""
      }
    ]
  },
  "toneAndStyle": {
    "score": 0,
    "tips": [
      {
        "type": "improve",
        "tip": "",
        "explanation": ""
      }
    ]
  },
  "content": {
    "score": 0,
    "tips": [
      {
        "type": "improve",
        "tip": "",
        "explanation": ""
      }
    ]
  },
  "structure": {
    "score": 0,
    "tips": [
      {
        "type": "improve",
        "tip": "",
        "explanation": ""
      }
    ]
  },
  "skills": {
    "score": 0,
    "tips": [
      {
        "type": "improve",
        "tip": "",
        "explanation": ""
      }
    ]
  },
  "matchedKeywords": [],
  "missingKeywords": [],
  "overallSummary": "",
  "jobMatch": {
    "score": 0,
    "verdict": "",
    "note": "",
    "keyGaps": [],
    "strengths": []
  }
}

Rules:
- Return JSON only.
- Do not include markdown, backticks, comments, or any text outside JSON.
- Every score must be from 0 to 100.
- Give 3 to 4 tips in each category.
- Each tip should have a short title and a practical explanation.
- Include both good and improve tips where appropriate.
- If no target role is provided, set jobMatch.score to null.

Resume:
${resumeText.slice(0, 10000)}
`;

    const aiResponse = await generateText(prompt);
    const parsed = extractJson(aiResponse);
    const categories = {
      "ATS": {
        score: clampScore(parsed.ATS?.score ?? parsed.ats_score, 0),
        tips: ensureArray(parsed.ATS?.tips || parsed.ats_tips).map((tip) =>
          normalizeTip(tip)
        ),
      },
      "Tone & Style": getCategory(parsed, "toneAndStyle"),
      "Content": getCategory(parsed, "content"),
      "Structure": getCategory(parsed, "structure"),
      "Skills": getCategory(parsed, "skills"),
    };
    const categoryList = Object.values(categories);
    const improvements = buildImprovements(categories);
    const strengths = [
      ...ensureArray(parsed.jobMatch?.strengths || parsed.job_match?.strengths),
      ...collectTips(categoryList, "good"),
    ];
    const missingKeywords = ensureArray(
      parsed.missingKeywords || parsed.missing_skills || parsed.jobMatch?.keyGaps
    );
    const matchedKeywords = ensureArray(parsed.matchedKeywords || parsed.present_skills);
    const overallScore = clampScore(
      parsed.overallScore ?? parsed.ats_score ?? parsed.ATS?.score,
      0
    );
    const jobMatch = parsed.jobMatch || parsed.job_match || {};

    const report = await ResumeReport.create({
      userId: req.auth?.userId || "anonymous",
      fileName: req.file.originalname,
      companyName,
      targetRole: jobRole,
      score: overallScore,
      strengths: strengths.slice(0, 10),
      keywordGaps: [
        ...missingKeywords,
        ...ensureArray(jobMatch.keyGaps || jobMatch.key_gaps),
      ].slice(0, 12),
      suggestions: improvements.map((item) => item.suggestion).slice(0, 12),
      weaknesses: ensureArray(jobMatch.keyGaps || jobMatch.key_gaps).slice(0, 10),
      atsSummary:
        parsed.ats_summary ||
        collectTips([categories.ATS], "improve").join(" ") ||
        "",
      overallSummary: parsed.overallSummary || parsed.overall_summary || "",
      resumeExcerpt: buildResumeExcerpt(resumeText),
      presentSkills: matchedKeywords.slice(0, 12),
      improvements: improvements.slice(0, 12),
      atsBreakdown: {
        keywords: categories.Skills.score || null,
        formatting: categories.Structure.score || null,
        readability: categories["Tone & Style"].score || null,
      },
      jobMatch: {
        score: jobRole ? clampScore(jobMatch.score, overallScore) : null,
        verdict: jobMatch.verdict || "",
        note: jobMatch.note || "",
        keyGaps: ensureArray(jobMatch.keyGaps || jobMatch.key_gaps),
        strengths: ensureArray(jobMatch.strengths),
      },
    });

    return res.status(200).json({
      success: true,
      data: parsed,
      report,
    });
  } catch (error) {
    console.error("Resume analyzer error:", error);
    next(error);
  } finally {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

const getResumeReports = async (req, res, next) => {
  try {
    const userId = req.auth?.userId || "anonymous";
    const reports = await ResumeReport.find({ userId }).sort({ createdAt: -1 });
    return res.status(200).json(reports);
  } catch (error) {
    next(error);
  }
};

const deleteResumeReport = async (req, res, next) => {
  try {
    const userId = req.auth?.userId || "anonymous";
    const deleted = await ResumeReport.findOneAndDelete({
      _id: req.params.id,
      userId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Resume report not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Resume report deleted",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeResume,
  getResumeReports,
  deleteResumeReport,
};
