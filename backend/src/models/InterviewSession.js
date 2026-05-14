const mongoose = require("mongoose");

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    role: { type: String, required: true, trim: true },
    company: { type: String, default: "", trim: true },
    experience: { type: String, trim: true },
    experienceLevel: { type: String, required: true, trim: true },
    type: { type: String, trim: true },
    interviewType: { type: String, required: true, trim: true },
    difficulty: { type: String, required: true, trim: true },
    resumeText: { type: String, default: "" },
    jobDescription: { type: String, default: "" },
    interviewContext: { type: mongoose.Schema.Types.Mixed, default: null },
    questions: [{ type: String }],
    answers: [{ type: String }],
    askedQuestions: [{ type: String }],
    evaluations: [{ type: mongoose.Schema.Types.Mixed }],
    currentSection: {
      type: String,
      enum: ["HR", "Technical", "Coding"],
      default: "HR",
      index: true,
    },
    questionCount: { type: Number, default: 5, min: 1, max: 15 },
    status: {
      type: String,
      enum: ["pending", "draft", "active", "running", "completed", "abandoned"],
      default: "active",
      index: true,
    },
    currentQuestionIndex: { type: Number, default: 0, min: 0 },
    currentQuestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewQuestion",
      default: null,
    },
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "InterviewQuestion",
      },
    ],
    answerIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "InterviewAnswer",
      },
    ],
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewReport",
      default: null,
    },
    latestFeedbackSummary: { type: String, default: "" },
    finalFeedback: { type: mongoose.Schema.Types.Mixed, default: null },
    finalReport: { type: mongoose.Schema.Types.Mixed, default: null },
    overallScore: { type: Number, default: null },
    score: { type: Number, default: null },
    bestAnswerScore: { type: Number, default: null },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewSession", interviewSessionSchema);
