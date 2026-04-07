function buildRoadmapDiagram(phases = []) {
  const nodes = phases.map((phase, index) => ({
    id: `phase-${index + 1}`,
    label: phase.phase || `Phase ${index + 1}`,
    step: index + 1,
    duration: phase.duration || '',
    completed: !!phase.completed,
    type: index === phases.length - 1 ? 'end' : index === 0 ? 'start' : 'step',
  }));

  const edges = nodes.slice(0, -1).map((node, index) => ({
    id: `edge-${index + 1}`,
    from: node.id,
    to: nodes[index + 1].id,
    label: 'next',
  }));

  return { nodes, edges };
}

module.exports = { buildRoadmapDiagram };
