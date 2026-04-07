function createValidationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  error.userMessage = message;
  return error;
}

function cleanStringArray(value, fieldName) {
  if (!Array.isArray(value)) {
    throw createValidationError(`${fieldName} must be an array of strings.`);
  }

  const cleaned = value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);

  if (!cleaned.length) {
    throw createValidationError(`${fieldName} must contain at least one valid value.`);
  }

  return cleaned;
}

function validateGenerateRoadmapPayload(body = {}) {
  const {
    targetRole,
    role,
    currentSkills,
    experienceLevel,
    level,
    weeklyHours,
    dailyHours,
    durationInMonths,
    duration,
    goalType,
    notes,
  } = body;

  const resolvedTargetRole = typeof targetRole === 'string' && targetRole.trim()
    ? targetRole.trim()
    : typeof role === 'string' && role.trim()
      ? role.trim()
      : '';

  const resolvedExperienceLevel = experienceLevel || level;
  const resolvedWeeklyHours = weeklyHours ?? dailyHours ?? 8;
  const resolvedGoalType = goalType || 'Upskilling';

  let resolvedDurationInMonths = durationInMonths;
  if (resolvedDurationInMonths == null && typeof duration === 'string') {
    const parsed = Number.parseInt(duration, 10);
    resolvedDurationInMonths = Number.isFinite(parsed) ? parsed : null;
  }

  if (!resolvedTargetRole) {
    throw createValidationError('targetRole is required.');
  }

  const normalizedSkills = Array.isArray(currentSkills) && currentSkills.length
    ? cleanStringArray(currentSkills, 'currentSkills')
    : [resolvedTargetRole];

  if (!['Beginner', 'Intermediate', 'Advanced'].includes(resolvedExperienceLevel)) {
    throw createValidationError('experienceLevel must be Beginner, Intermediate, or Advanced.');
  }

  const normalizedWeeklyHours = Number(resolvedWeeklyHours);
  if (!Number.isFinite(normalizedWeeklyHours) || normalizedWeeklyHours < 1 || normalizedWeeklyHours > 168) {
    throw createValidationError('weeklyHours must be a number between 1 and 168.');
  }

  const normalizedDuration = Number(resolvedDurationInMonths);
  if (!Number.isInteger(normalizedDuration) || normalizedDuration < 1 || normalizedDuration > 36) {
    throw createValidationError('durationInMonths must be an integer between 1 and 36.');
  }

  if (!['Job', 'Internship', 'Switch', 'Upskilling'].includes(resolvedGoalType)) {
    throw createValidationError('goalType must be Job, Internship, Switch, or Upskilling.');
  }

  return {
    targetRole: resolvedTargetRole,
    currentSkills: normalizedSkills,
    experienceLevel: resolvedExperienceLevel,
    weeklyHours: normalizedWeeklyHours,
    durationInMonths: normalizedDuration,
    goalType: resolvedGoalType,
    notes: typeof notes === 'string' ? notes.trim() : '',
  };
}

function validateToggleTaskPayload(body = {}) {
  const { roadmapId, phaseIndex, taskIndex } = body;

  if (!roadmapId || typeof roadmapId !== 'string') {
    throw createValidationError('roadmapId is required.');
  }

  const normalizedPhaseIndex = Number(phaseIndex);
  const normalizedTaskIndex = Number(taskIndex);

  if (!Number.isInteger(normalizedPhaseIndex) || normalizedPhaseIndex < 0) {
    throw createValidationError('phaseIndex must be a non-negative integer.');
  }

  if (!Number.isInteger(normalizedTaskIndex) || normalizedTaskIndex < 0) {
    throw createValidationError('taskIndex must be a non-negative integer.');
  }

  return {
    roadmapId,
    phaseIndex: normalizedPhaseIndex,
    taskIndex: normalizedTaskIndex,
  };
}

module.exports = {
  validateGenerateRoadmapPayload,
  validateToggleTaskPayload,
};
