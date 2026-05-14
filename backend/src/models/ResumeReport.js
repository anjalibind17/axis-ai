const mongoose = require('mongoose');

const resumeReportSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  fileName: String,
  companyName: String,
  targetRole: String,
  score: Number,
  strengths: [String],
  weaknesses: [String],
  suggestions: [String],
  keywordGaps: [String],
  atsSummary: String,
  overallSummary: String,
  resumeExcerpt: String,
  presentSkills: [String],
  improvements: [
    {
      priority: String,
      category: String,
      suggestion: String,
    },
  ],
  atsBreakdown: {
    keywords: Number,
    formatting: Number,
    readability: Number,
  },
  jobMatch: {
    score: Number,
    verdict: String,
    note: String,
    keyGaps: [String],
    strengths: [String],
  },
}, { timestamps: true });

module.exports = mongoose.model('ResumeReport', resumeReportSchema);
