const mongoose = require("mongoose");

const askedQuestionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      index: true,
    },
    questionBankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QuestionBank",
      required: true,
      index: true,
    },
    interviewQuestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewQuestion",
      default: null,
    },
    userId: { type: String, required: true, index: true },
    questionText: { type: String, required: true, trim: true },
    askedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

askedQuestionSchema.index({ sessionId: 1, questionBankId: 1 }, { unique: true });

module.exports = mongoose.model("AskedQuestion", askedQuestionSchema);
