const {
  createRoadmap,
  getCuratedMapSectionsForRole,
  getRoadmapById,
  getRoadmapHistory,
  toggleRoadmapTask,
} = require('../services/roadmapWorkflowService');
const {
  validateGenerateRoadmapPayload,
  validateToggleTaskPayload,
} = require('../validation/roadmapValidation');

function resolveCreatedBy(req) {
  const rawUserId =
    req.user?._id ||
    req.user?.id ||
    req.auth?.userId ||
    req.auth?.userid?._id ||
    req.auth?.userid;

  if (!rawUserId) {
    const error = new Error('Unauthorized');
    error.statusCode = 401;
    error.userMessage = 'Unauthorized';
    throw error;
  }

  return String(rawUserId);
}

function serializeRoadmapForClient(roadmapDoc) {
  const roadmap = typeof roadmapDoc.toObject === 'function' ? roadmapDoc.toObject() : roadmapDoc;
  const roadmapMapSections =
    Array.isArray(roadmap.roadmapMapSections) && roadmap.roadmapMapSections.length
      ? roadmap.roadmapMapSections
      : getCuratedMapSectionsForRole(roadmap.targetRole);

  return {
    ...roadmap,
    userId: roadmap.createdBy,
    role: roadmap.targetRole,
    level: roadmap.input?.experienceLevel,
    duration: roadmap.estimatedDuration,
    roadmapMapSections,
    phases: (roadmap.phases || []).map((phase) => ({
      ...phase,
      phase: phase.phaseTitle,
      topics: (phase.tasks || []).map((task) => task.title),
      projects: (phase.tasks || []).map((task) => task.deliverable).filter(Boolean),
      outcomes: phase.objective ? [phase.objective] : [],
      completed: (phase.tasks || []).length > 0 && (phase.tasks || []).every((task) => task.status),
    })),
  };
}

exports.generateRoadmap = async (req, res, next) => {
  try {
    const createdBy = resolveCreatedBy(req);
    const input = validateGenerateRoadmapPayload(req.body);
    const roadmap = await createRoadmap({ createdBy, input });

    res.status(201).json(serializeRoadmapForClient(roadmap));
  } catch (error) {
    next(error);
  }
};

exports.getRoadmaps = async (req, res, next) => {
  try {
    const createdBy = resolveCreatedBy(req);
    const roadmaps = await getRoadmapHistory(createdBy);

    res.json(roadmaps.map(serializeRoadmapForClient));
  } catch (error) {
    next(error);
  }
};

exports.getRoadmap = async (req, res, next) => {
  try {
    const createdBy = resolveCreatedBy(req);
    const roadmap = await getRoadmapById({
      roadmapId: req.params.id,
      createdBy,
    });

    res.json(serializeRoadmapForClient(roadmap));
  } catch (error) {
    next(error);
  }
};

exports.toggleTask = async (req, res, next) => {
  try {
    const createdBy = resolveCreatedBy(req);
    const payload = validateToggleTaskPayload(req.body);
    const roadmap = await toggleRoadmapTask({
      createdBy,
      ...payload,
    });

    res.json(serializeRoadmapForClient(roadmap));
  } catch (error) {
    next(error);
  }
};

exports.togglePhase = async (req, res, next) => {
  try {
    const createdBy = resolveCreatedBy(req);
    const { roadmapId, phaseIndex } = req.body;
    const roadmap = await getRoadmapById({ roadmapId, createdBy });
    const phase = roadmap.phases?.[Number(phaseIndex)];

    if (!phase) {
      const error = new Error('Invalid phaseIndex.');
      error.statusCode = 400;
      error.userMessage = 'Invalid phaseIndex.';
      throw error;
    }

    const shouldComplete = !(phase.tasks || []).every((task) => task.status);
    phase.tasks.forEach((task) => {
      task.status = shouldComplete;
    });
    await roadmap.save();

    res.json(serializeRoadmapForClient(roadmap));
  } catch (error) {
    next(error);
  }
};

exports.deleteRoadmap = async (req, res, next) => {
  try {
    const createdBy = resolveCreatedBy(req);
    const roadmap = await getRoadmapById({
      roadmapId: req.params.id,
      createdBy,
    });

    await roadmap.deleteOne();

    res.json({ success: true, message: 'Roadmap deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
