const { hasInngest, inngest } = require('./client');
const { roadmapWorkflow } = require('./functions/roadmapWorkflow');

let serve = null;

try {
  ({ serve } = require('inngest/express'));
} catch (_error) {
  serve = null;
}

const functions = [roadmapWorkflow].filter(Boolean);

const inngestHandler =
  hasInngest && serve
    ? serve({
        client: inngest,
        functions,
      })
    : null;

module.exports = {
  inngest,
  hasInngest,
  functions,
  inngestHandler,
};
