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
    prompt: { type: String, required: true, trim: true },
    category: { type: String, default: "" },
    difficulty: { type: String, default: "" },
    followUpReason: { type: String, default: "" },
    askedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewQuestion", interviewQuestionSchema);
