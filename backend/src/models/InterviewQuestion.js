const mongoose = require("mongoose");

const interviewQuestionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      index: true,
    },
    userId: { type: String, required: true, index: true },
    order: { type: Number, required: true, min: 1 },
    questionBankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QuestionBank",
      default: null,
      index: true,
    },
    prompt: { type: String, required: true, trim: true },
    questionText: { type: String, trim: true },
    section: {
      type: String,
      enum: ["HR", "Technical", "Coding"],
      default: "HR",
      index: true,
    },
    questionType: { type: String, default: "" },
    category: { type: String, default: "" },
    difficulty: { type: String, default: "" },
    expectedAnswer: { type: String, default: "" },
    timeLimitSeconds: { type: Number, default: 60, min: 15, max: 600 },
    expectedPoints: [{ type: String }],
    followUpQuestion: { type: String, default: "" },
    followUpReason: { type: String, default: "" },
    tags: [{ type: String, trim: true }],
    askedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewQuestion", interviewQuestionSchema);
