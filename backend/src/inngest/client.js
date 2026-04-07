let InngestCtor = null;

try {
  ({ Inngest: InngestCtor } = require('inngest'));
} catch (_error) {
  InngestCtor = null;
}

const inngest = InngestCtor
  ? new InngestCtor({
      id: 'axis-ai',
      name: 'Axis AI Workflows',
    })
  : null;

module.exports = { inngest, hasInngest: !!inngest };
