const mongoose = require("mongoose");

const mockAnswerSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    expectedAnswerPoints: [{ type: String }],
    score: { type: Number, min: 0, max: 10, default: 0 },
    communicationScore: { type: Number, min: 0, max: 100, default: 0 },
    technicalAccuracyScore: { type: Number, min: 0, max: 100, default: 0 },
    confidenceScore: { type: Number, min: 0, max: 100, default: 0 },
    clarityScore: { type: Number, min: 0, max: 100, default: 0 },
    grammarScore: { type: Number, min: 0, max: 100, default: 0 },
    feedback: { type: String, default: "" },
    clarityAnalysis: { type: String, default: "" },
    grammarFeedback: { type: String, default: "" },
    strengths: [{ type: String }],
    mistakes: [{ type: String }],
    improvements: [{ type: String }],
    confidenceTips: [{ type: String }],
    idealAnswer: { type: String, default: "" },
    timeTakenSeconds: { type: Number, default: 0, min: 0 },
    inputMethod: { type: String, enum: ["text", "voice"], default: "text" },
    answeredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const mockQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    type: { type: String, default: "" },
    difficulty: { type: String, default: "" },
    expectedAnswerPoints: [{ type: String }],
    askedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const mockInterviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    company: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, trim: true, index: true },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
      index: true,
    },
    section: {
      type: String,
      enum: [
        "HR Round",
        "Technical Round",
        "DSA Round",
        "System Design",
        "Aptitude Round",
        "Behavioral Round",
        "HR",
        "TR",
        "MR",
        "DSA",
        "Core CS",
      ],
      default: "HR",
      index: true,
    },
    resumeContext: {
      fileName: { type: String, default: "" },
      extractedText: { type: String, default: "" },
      skills: [{ type: String }],
      projects: [{ type: String }],
      weakAreas: [{ type: String }],
    },
    jobDescription: { type: String, default: "" },
    questionLimit: { type: Number, default: 5, min: 1, max: 15 },
    currentQuestion: { type: mockQuestionSchema, default: null },
    askedQuestions: [{ type: String }],
    questions: [mockQuestionSchema],
    answers: [mockAnswerSchema],
    feedback: [{ type: mongoose.Schema.Types.Mixed }],
    scores: [{ type: Number, min: 0, max: 10 }],
    finalReport: { type: mongoose.Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ["active", "completed", "abandoned"],
      default: "active",
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MockInterviewSession", mockInterviewSessionSchema);
