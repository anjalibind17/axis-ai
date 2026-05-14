const mongoose = require("mongoose");

const questionBankSchema = new mongoose.Schema(
  {
    company: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, trim: true, index: true },
    type: {
      type: String,
      required: true,
      trim: true,
      enum: ["DSA", "HR", "Core CS", "System Design"],
      index: true,
    },
    difficulty: {
      type: String,
      required: true,
      trim: true,
      enum: ["Easy", "Medium", "Hard"],
      index: true,
    },
    question: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true }],
    expectedAnswer: { type: String, default: "" },
    sourceNote: {
      type: String,
      default: "Curated from common public interview patterns and practice banks.",
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

questionBankSchema.index(
  { company: 1, role: 1, type: 1, difficulty: 1, question: 1 },
  { unique: true }
);

module.exports = mongoose.model("QuestionBank", questionBankSchema);
