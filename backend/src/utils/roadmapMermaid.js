function escapeLabel(value = '') {
  return String(value)
    .replace(/"/g, '\\"')
    .replace(/\n/g, ' ')
    .trim();
}

function buildRoadmapMermaid(title, phases = []) {
  const lines = ['flowchart TD', `ROOT["${escapeLabel(title || 'Roadmap')}"]`];

  phases.forEach((phase, index) => {
    const phaseId = `P${index + 1}`;
    const parentId = index === 0 ? 'ROOT' : `P${index}`;
    const phaseLabel = `${index + 1}. ${phase.phase || `Phase ${index + 1}`}`;

    lines.push(`${parentId} --> ${phaseId}["${escapeLabel(phaseLabel)}"]`);

    const children = [
      ...(phase.topics || []).slice(0, 2).map((item, childIndex) => ({
        id: `${phaseId}T${childIndex + 1}`,
        label: item,
      })),
      ...(phase.projects || []).slice(0, 1).map((item, childIndex) => ({
        id: `${phaseId}P${childIndex + 1}`,
        label: item,
      })),
      ...(phase.outcomes || []).slice(0, 1).map((item, childIndex) => ({
        id: `${phaseId}O${childIndex + 1}`,
        label: item,
      })),
    ];

    children.forEach((child) => {
      lines.push(`${phaseId} --> ${child.id}["${escapeLabel(child.label)}"]`);
    });
  });

  return lines.join('\n');
}

module.exports = { buildRoadmapMermaid };
