const mongoose = require("mongoose");

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: "" },
    expectedOutput: { type: String, default: "" },
    explanation: { type: String, default: "" },
    hidden: { type: Boolean, default: false },
  },
  { _id: false }
);

const codingEvaluationSchema = new mongoose.Schema(
  {
    score: { type: Number, default: null },
    correctness: { type: Number, default: null },
    optimization: { type: Number, default: null },
    codeQuality: { type: Number, default: null },
    communication: { type: Number, default: null },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    improvements: [{ type: String }],
    idealApproach: { type: String, default: "" },
    timeComplexity: { type: String, default: "" },
    spaceComplexity: { type: String, default: "" },
  },
  { _id: false }
);

const codingInterviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    difficulty: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["active", "completed", "abandoned"],
      default: "active",
      index: true,
    },
    problem: {
      title: { type: String, required: true },
      description: { type: String, required: true },
      constraints: [{ type: String }],
      examples: [testCaseSchema],
      inputFormat: { type: String, default: "" },
      outputFormat: { type: String, default: "" },
      hiddenTestCases: [testCaseSchema],
      expectedSolutionApproach: { type: String, default: "" },
      timeComplexity: { type: String, default: "" },
      spaceComplexity: { type: String, default: "" },
      starterCode: {
        cpp: { type: String, default: "" },
        java: { type: String, default: "" },
        python: { type: String, default: "" },
        javascript: { type: String, default: "" },
      },
    },
    code: { type: String, default: "" },
    language: { type: String, default: "javascript" },
    customInput: { type: String, default: "" },
    runResults: { type: mongoose.Schema.Types.Mixed, default: null },
    explanationAnswer: { type: String, default: "" },
    followUps: [
      {
        question: { type: String, default: "" },
        answer: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    evaluation: { type: codingEvaluationSchema, default: null },
    report: { type: mongoose.Schema.Types.Mixed, default: null },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CodingInterviewSession", codingInterviewSessionSchema);
