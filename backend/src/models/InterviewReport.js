const mongoose = require("mongoose");

const questionAnalysisSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewQuestion",
      required: true,
    },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    score: { type: Number, default: null },
    correctness: { type: Number, default: null },
    summary: { type: String, default: "" },
    positives: [{ type: String }],
    missingPoints: [{ type: String }],
    idealAnswer: { type: String, default: "" },
    timeTakenSeconds: { type: Number, default: 0 },
    confidenceScore: { type: Number, default: null },
  },
  { _id: false }
);

const interviewReportSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      unique: true,
      index: true,
    },
    userId: { type: String, required: true, index: true },
    overallScore: { type: Number, default: null },
    categoryScores: {
      confidence: { type: Number, default: null },
      correctness: { type: Number, default: null },
      clarity: { type: Number, default: null },
      technicalDepth: { type: Number, default: null },
      communicationQuality: { type: Number, default: null },
    },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    repeatedMistakes: [{ type: String }],
    recommendations: [{ type: String }],
    readinessVerdict: { type: String, default: "" },
    personalizedImprovementRoadmap: [{ type: String }],
    summary: { type: String, default: "" },
    questionAnalyses: [questionAnalysisSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewReport", interviewReportSchema);
