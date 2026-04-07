const { inngest, hasInngest } = require('../client');
const { createRoadmapRecord } = require('../../services/roadmapWorkflowService');

const roadmapWorkflow = hasInngest
  ? inngest.createFunction(
      { id: 'generate-roadmap-workflow' },
      { event: 'roadmap/generate.requested' },
      async ({ event, step }) => {
        const payload = event.data || {};

        const roadmap = await step.run('generate-and-save-roadmap', async () => {
          return createRoadmapRecord({
            userId: payload.userId,
            role: payload.role,
            level: payload.level,
            duration: payload.duration,
            dailyHours: payload.dailyHours,
            workflowRunId: event.id,
          });
        });

        return {
          roadmapId: roadmap._id.toString(),
          workflowRunId: event.id,
          diagram: roadmap.diagram,
        };
      },
    )
  : null;

module.exports = { roadmapWorkflow };
