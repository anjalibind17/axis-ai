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

const shortenSuggestion = (text) => {
  if (!text) return "";

  const cleaned = String(text).replace(/\s+/g, " ").trim();
  if (cleaned.length <= 90) return cleaned;

  return `${cleaned.slice(0, 87).trim()}...`;
};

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
   const jobRole = req.body.targetRole || "";

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({
        success: false,
        message: "Could not extract text from resume",
      });
    }

    const prompt = `
You are an expert resume analyst, ATS specialist, and career coach.

Analyze the following resume ${jobRole ? `for the role "${jobRole}"` : ""}.

Return ONLY valid JSON in this exact format:
{
  "ats_score": 0,
  "ats_breakdown": {
    "keywords": 0,
    "formatting": 0,
    "readability": 0
  },
  "ats_summary": "",
  "improvements": [
    {
      "priority": "high",
      "category": "Content",
      "suggestion": ""
    }
  ],
  "present_skills": [],
  "missing_skills": [],
  "job_match": {
    "score": 0,
    "verdict": "",
    "note": "",
    "key_gaps": [],
    "strengths": []
  },
  "overall_summary": ""
}

Rules:
- Return only JSON
- No markdown
- No explanation outside JSON
- Give 5 to 8 improvements
- Keep each improvement.suggestion short, practical, and under 12 words
- If no job role is provided, keep job_match.score as null

Resume:
${resumeText.slice(0, 8000)}
`;

    const aiResponse = await generateText(prompt);
    const parsed = extractJson(aiResponse);

    const report = await ResumeReport.create({
      userId: req.auth?.userId || "anonymous",
      fileName: req.file.originalname,
      targetRole: jobRole,
      score: parsed.ats_score ?? parsed.job_match?.score ?? 0,
      strengths: parsed.job_match?.strengths || [],
      keywordGaps: parsed.missing_skills || parsed.job_match?.key_gaps || [],
      suggestions: (parsed.improvements || [])
        .map((item) => shortenSuggestion(item.suggestion))
        .filter(Boolean),
      weaknesses: parsed.job_match?.key_gaps || [],
      atsSummary: parsed.ats_summary || "",
      overallSummary: parsed.overall_summary || "",
      resumeExcerpt: buildResumeExcerpt(resumeText),
      presentSkills: parsed.present_skills || [],
      improvements: (parsed.improvements || []).map((item) => ({
        priority: item?.priority || "medium",
        category: item?.category || "General",
        suggestion: shortenSuggestion(item?.suggestion),
      })),
      atsBreakdown: {
        keywords: parsed.ats_breakdown?.keywords ?? null,
        formatting: parsed.ats_breakdown?.formatting ?? null,
        readability: parsed.ats_breakdown?.readability ?? null,
      },
      jobMatch: {
        score: parsed.job_match?.score ?? null,
        verdict: parsed.job_match?.verdict || "",
        note: parsed.job_match?.note || "",
        keyGaps: parsed.job_match?.key_gaps || [],
        strengths: parsed.job_match?.strengths || [],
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
