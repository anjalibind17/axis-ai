const mongoose = require("mongoose");

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    role: { type: String, required: true, trim: true },
    experienceLevel: { type: String, required: true, trim: true },
    interviewType: { type: String, required: true, trim: true },
    difficulty: { type: String, required: true, trim: true },
    jobDescription: { type: String, default: "" },
    questionCount: { type: Number, default: 5, min: 1, max: 15 },
    status: {
      type: String,
      enum: ["draft", "active", "completed", "abandoned"],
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
    overallScore: { type: Number, default: null },
    bestAnswerScore: { type: Number, default: null },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewSession", interviewSessionSchema);
