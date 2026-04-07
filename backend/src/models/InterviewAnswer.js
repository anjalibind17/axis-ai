const mongoose = require("mongoose");

const evaluationSchema = new mongoose.Schema(
  {
    score: { type: Number, default: null },
    confidence: { type: Number, default: null },
    clarity: { type: Number, default: null },
    technicalDepth: { type: Number, default: null },
    communicationQuality: { type: Number, default: null },
    positives: [{ type: String }],
    missingPoints: [{ type: String }],
    improvementTips: [{ type: String }],
    improvedAnswer: { type: String, default: "" },
    idealAnswer: { type: String, default: "" },
    summary: { type: String, default: "" },
  },
  { _id: false }
);

const interviewAnswerSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewQuestion",
      required: true,
      index: true,
    },
    userId: { type: String, required: true, index: true },
    answerText: { type: String, required: true, trim: true },
    inputMethod: {
      type: String,
      enum: ["text", "voice"],
      default: "text",
    },
    answeredAt: { type: Date, default: Date.now },
    evaluation: { type: evaluationSchema, default: () => ({}) },
  },
  { timestamps: true }
);

module.exports = mongoose.model("InterviewAnswer", interviewAnswerSchema);
