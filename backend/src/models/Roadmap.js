const mongoose = require('mongoose');

const roadmapTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    resources: { type: [String], default: [] },
    deliverable: { type: String, required: true, trim: true },
    status: { type: Boolean, default: false },
  },
  { _id: false }
);

const roadmapMapItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ['essential', 'alternative', 'optional'],
      default: 'essential',
    },
    children: {
      type: [
        new mongoose.Schema(
          {
            label: { type: String, required: true, trim: true },
            priority: {
              type: String,
              enum: ['essential', 'alternative', 'optional'],
              default: 'optional',
            },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { _id: false }
);

const roadmapMapSectionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ['essential', 'alternative', 'optional'],
      default: 'essential',
    },
    leftItems: { type: [roadmapMapItemSchema], default: [] },
    rightItems: { type: [roadmapMapItemSchema], default: [] },
  },
  { _id: false }
);

const roadmapPhaseSchema = new mongoose.Schema(
  {
    phaseTitle: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    objective: { type: String, required: true, trim: true },
    tasks: { type: [roadmapTaskSchema], default: [] },
  },
  { _id: false }
);

const roadmapInputSchema = new mongoose.Schema(
  {
    targetRole: { type: String, required: true, trim: true },
    currentSkills: { type: [String], default: [] },
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
    },
    weeklyHours: { type: Number, required: true, min: 1, max: 168 },
    durationInMonths: { type: Number, required: true, min: 1, max: 36 },
    goalType: {
      type: String,
      enum: ['Job', 'Internship', 'Switch', 'Upskilling'],
      required: true,
    },
    notes: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const roadmapSchema = new mongoose.Schema(
  {
    createdBy: { type: String, required: true, index: true },
    input: { type: roadmapInputSchema, required: true },
    title: { type: String, required: true, trim: true },
    targetRole: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    estimatedDuration: { type: String, required: true, trim: true },
    phases: { type: [roadmapPhaseSchema], default: [] },
    roadmapMapSections: { type: [roadmapMapSectionSchema], default: [] },
    finalOutcome: { type: String, required: true, trim: true },
    recommendations: { type: [String], default: [] },
    provider: { type: String, default: 'gemini', trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Roadmap', roadmapSchema);
