import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Clock3, Flag, MoreHorizontal, Sparkles, Target } from 'lucide-react';
import DashboardLayout from '../common/DashboardLayout';
import api from '../../services/api';

function shortText(value, max = 120) {
  if (!value) return '';
  const text = String(value).trim();
  return text.length > max ? `${text.slice(0, max).trim()}...` : text;
}

function compactHeading(value, fallback) {
  const text = String(value || fallback || '').trim();
  if (!text) return '';

  const cleaned = text
    .replace(/^phase\s*\d+\s*:\s*/i, '')
    .replace(/^step\s*\d+\s*:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  return shortText(cleaned || text, 38);
}

function getPriorityStyles(priority = 'essential') {
  if (priority === 'alternative') {
    return {
      background: '#fde68a',
      color: '#111827',
      border: '2px solid #111827',
    };
  }

  if (priority === 'optional') {
    return {
      background: '#bfdbfe',
      color: '#111827',
      border: '2px solid #111827',
    };
  }

  return {
    background: '#fff200',
    color: '#111827',
    border: '2px solid #111827',
  };
}

function buildCurvePath(from, to, bendScale = 0.4) {
  const distance = Math.abs(to.x - from.x);
  const bend = Math.max(36, Math.min(72, distance * bendScale));
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`;
}

function buildDiagram(activeRoadmap) {
  if (!activeRoadmap) {
    return { centerTitle: 'Roadmap', rows: [] };
  }

  const sections = Array.isArray(activeRoadmap.roadmapMapSections) ? activeRoadmap.roadmapMapSections : [];
  const rows = sections.length
    ? sections.map((section, index) => ({
        sectionIndex: index,
        title: compactHeading(section.title, `Section ${index + 1}`),
        priority: section.priority || 'essential',
        leftItems: (section.leftItems || []).slice(0, 4).map((item, itemIndex) => ({
          ...item,
          __id: `section-${index}-left-${itemIndex}`,
        })),
        rightItems: (section.rightItems || []).slice(0, 4).map((item, itemIndex) => ({
          ...item,
          __id: `section-${index}-right-${itemIndex}`,
        })),
      }))
    : (activeRoadmap.phases || []).map((phase, index) => {
        const tasks = (phase.tasks || []).slice(0, 8).map((task, taskIndex) => ({
          label: compactHeading(task.title, 'Task'),
          priority: 'essential',
          children: [],
          __id: `section-${index}-task-${taskIndex}`,
        }));
        const midpoint = Math.ceil(tasks.length / 2);

        return {
          sectionIndex: index,
          title: compactHeading(phase.phaseTitle || phase.phase || `Phase ${index + 1}`, `Phase ${index + 1}`),
          priority: 'essential',
          leftItems: tasks.slice(0, midpoint),
          rightItems: tasks.slice(midpoint),
        };
      });

  return {
    centerTitle: compactHeading(activeRoadmap.targetRole || activeRoadmap.role || activeRoadmap.title, 'Roadmap'),
    rows,
  };
}

function BranchItem({ item, align = 'left' }) {
  const styles = getPriorityStyles(item.priority);

  return (
    <div className={`d-flex flex-column ${align === 'left' ? 'align-items-end' : 'align-items-start'}`}>
      <div
        data-roadmap-item={item.__id}
        className="rounded-0 px-3 py-2"
        style={{
          ...styles,
          boxShadow: '0 4px 10px rgba(15, 23, 42, 0.05)',
          width: 'fit-content',
          maxWidth: 260,
          minHeight: 40,
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div className="fw-medium" style={{ lineHeight: 1.15, fontSize: 12.5 }}>
          {item.label}
        </div>
      </div>

      {Array.isArray(item.children) && item.children.length > 0 && (
        <div className={`mt-2 d-flex flex-column gap-2 ${align === 'left' ? 'align-items-end' : 'align-items-start'}`}>
          {item.children.slice(0, 3).map((child, childIndex) => {
            const childStyles = getPriorityStyles(child.priority);

            return (
              <div
                key={`${item.__id}-child-${childIndex}`}
                data-roadmap-child={`${item.__id}-child-${childIndex}`}
                className="rounded-0 px-3 py-2"
                style={{
                  ...childStyles,
                  width: 'fit-content',
                  maxWidth: 220,
                  boxShadow: '0 4px 10px rgba(15, 23, 42, 0.04)',
                  position: 'relative',
                  zIndex: 2,
                }}
              >
                <div style={{ fontSize: 12, lineHeight: 1.15 }}>{child.label}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BranchColumn({ items, align = 'left' }) {
  const isLeft = align === 'left';
  const rightColumnPadding = 0;

  return (
    <div
      className={`position-relative d-flex flex-column ${isLeft ? 'align-items-end' : 'align-items-start'}`}
      style={{
        ...(isLeft ? {} : { paddingLeft: rightColumnPadding }),
        gap: 14,
      }}
    >
      {items.map((item, itemIndex) => (
        <div
          key={`${item.__id}-${itemIndex}`}
          style={{
            width: '100%',
            maxWidth: 360,
          }}
          className={`d-flex ${isLeft ? 'justify-content-end' : 'justify-content-start'} position-relative`}
        >
          <BranchItem item={item} align={align} />
        </div>
      ))}
    </div>
  );
}

function SectionNode({ section, roadmapId, onTogglePhase, togglingPhase }) {
  const styles = getPriorityStyles(section.priority);

  return (
    <div className="position-relative mx-auto" style={{ width: 220 }}>
      <div
        data-roadmap-section={section.sectionIndex}
        className="px-3 py-3 text-center"
        style={{
          ...styles,
          borderWidth: 3,
          boxShadow: '0 8px 22px rgba(15, 23, 42, 0.08)',
          width: 220,
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div className="small fw-semibold text-secondary mb-1" style={{ fontSize: 11 }}>
          Step {section.sectionIndex + 1}
        </div>
        <div className="fw-semibold" style={{ lineHeight: 1.2, fontSize: 14 }}>
          {section.title}
        </div>
        <button
          className="btn btn-sm rounded-pill px-2 py-0 mt-2"
          onClick={() => onTogglePhase(roadmapId, section.sectionIndex)}
          disabled={togglingPhase === `${roadmapId}-${section.sectionIndex}`}
          style={{ whiteSpace: 'nowrap', fontSize: 11 }}
        >
          {togglingPhase === `${roadmapId}-${section.sectionIndex}` ? '...' : 'Done'}
        </button>
      </div>
    </div>
  );
}

function RoadmapDiagram({ roadmap, onTogglePhase, togglingPhase }) {
  const diagram = useMemo(() => buildDiagram(roadmap), [roadmap]);
  const containerRef = useRef(null);
  const [paths, setPaths] = useState([]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const compute = () => {
      const containerRect = container.getBoundingClientRect();
      const nextPaths = [];

      diagram.rows.forEach((section) => {
        const sectionEl = container.querySelector(`[data-roadmap-section="${section.sectionIndex}"]`);
        if (!sectionEl) return;

        const sectionRect = sectionEl.getBoundingClientRect();
        const leftAnchor = {
          x: sectionRect.left - containerRect.left,
          y: sectionRect.top - containerRect.top + sectionRect.height / 2,
        };
        const rightAnchor = {
          x: sectionRect.right - containerRect.left,
          y: sectionRect.top - containerRect.top + sectionRect.height / 2,
        };

        section.leftItems.forEach((item) => {
          const itemEl = container.querySelector(`[data-roadmap-item="${item.__id}"]`);
          if (!itemEl) return;

          const itemRect = itemEl.getBoundingClientRect();
          const itemPoint = {
            x: itemRect.right - containerRect.left,
            y: itemRect.top - containerRect.top + itemRect.height / 2,
          };

          nextPaths.push({
            id: `${item.__id}-parent`,
            d: buildCurvePath(itemPoint, leftAnchor),
            color: '#60a5fa',
            width: 3,
          });

          (item.children || []).slice(0, 3).forEach((child, childIndex) => {
            const childEl = container.querySelector(`[data-roadmap-child="${item.__id}-child-${childIndex}"]`);
            if (!childEl) return;

            const childRect = childEl.getBoundingClientRect();
            nextPaths.push({
              id: `${item.__id}-child-${childIndex}`,
              d: buildCurvePath(
                {
                  x: itemRect.right - containerRect.left,
                  y: itemRect.top - containerRect.top + itemRect.height / 2,
                },
                {
                  x: childRect.right - containerRect.left,
                  y: childRect.top - containerRect.top + childRect.height / 2,
                }
              ),
              color: '#60a5fa',
              width: 3,
            });
          });
        });

        section.rightItems.forEach((item) => {
          const itemEl = container.querySelector(`[data-roadmap-item="${item.__id}"]`);
          if (!itemEl) return;

          const itemRect = itemEl.getBoundingClientRect();
          const itemPoint = {
            x: itemRect.left - containerRect.left,
            y: itemRect.top - containerRect.top + itemRect.height / 2,
          };

          nextPaths.push({
            id: `${item.__id}-parent`,
            d: buildCurvePath(rightAnchor, itemPoint),
            color: '#60a5fa',
            width: 3,
          });

          (item.children || []).slice(0, 3).forEach((child, childIndex) => {
            const childEl = container.querySelector(`[data-roadmap-child="${item.__id}-child-${childIndex}"]`);
            if (!childEl) return;

            const childRect = childEl.getBoundingClientRect();
            nextPaths.push({
              id: `${item.__id}-child-${childIndex}`,
              d: buildCurvePath(
                {
                  x: itemRect.left - containerRect.left,
                  y: itemRect.top - containerRect.top + itemRect.height / 2,
                },
                {
                  x: childRect.left - containerRect.left,
                  y: childRect.top - containerRect.top + childRect.height / 2,
                }
              ),
              color: '#60a5fa',
              width: 3,
            });
          });
        });

      });

      setPaths(nextPaths);
    };

    const raf = requestAnimationFrame(compute);
    window.addEventListener('resize', compute);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', compute);
    };
  }, [diagram]);

  if (!roadmap) return null;

  const totalRows = Math.max(diagram.rows.length, 1);

  return (
    <div
      className="rounded-4 overflow-auto"
      style={{
        background: 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.22) 1px, transparent 0)',
        backgroundSize: '18px 18px',
        maxHeight: 760,
        overflowX: 'hidden',
        overflowY: 'auto',
      }}
    >
      <div
        ref={containerRef}
        className="mx-auto px-3 px-lg-4 py-4"
        style={{ width: '100%', maxWidth: 1320, minHeight: 220 + totalRows * 190, position: 'relative' }}
      >
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-start gap-3 mb-4">
          <div className="rounded-4 px-3 py-3" style={{ background: '#fde68a', border: '2px solid #111827', maxWidth: 320 }}>
            <div className="small fw-semibold mb-2">Legend</div>
            <div className="small text-secondary d-flex flex-column gap-1">
              <span>Purple dot: Important topic</span>
              <span>Green dot: Completed topic</span>
              <span>Yellow box: Core workflow block</span>
            </div>
          </div>

          <div className="text-center flex-grow-1 pt-2">
            <div className="fw-semibold" style={{ fontSize: 24, lineHeight: 1.2, color: '#111827' }}>
              {shortText(diagram.centerTitle, 30)}
            </div>
          </div>

          <div className="rounded-4 px-3 py-3" style={{ background: '#fecdd3', border: '2px solid #111827', maxWidth: 320 }}>
            <div className="small fw-semibold mb-2">Workflow Focus</div>
            <div className="small text-secondary">
              Step-by-step roadmap with important keywords, practical order, and clear topic dependencies.
            </div>
          </div>
        </div>

        <svg className="position-absolute top-0 start-0 w-100 h-100" style={{ pointerEvents: 'none', overflow: 'visible' }}>
          {paths.map((path) => (
            <path
              key={path.id}
              d={path.d}
              fill="none"
              stroke={path.color}
              strokeWidth={path.width}
              strokeLinecap="round"
            />
          ))}
        </svg>

        <div className="position-relative d-flex flex-column gap-4">
          <div
            className="position-absolute top-0 bottom-0 start-50 translate-middle-x"
            style={{
              width: 0,
              borderLeft: '3px dashed #64748b',
              opacity: 0.7,
            }}
          />

          {diagram.rows.map((section, rowIndex) => (
            <div key={`${section.title}-${rowIndex}`} className="position-relative">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '360px 220px 360px',
                  columnGap: 72,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BranchColumn items={section.leftItems} align="left" />

                <SectionNode section={section} roadmapId={roadmap._id} onTogglePhase={onTogglePhase} togglingPhase={togglingPhase} />

                <BranchColumn items={section.rightItems} align="right" />
              </div>

              {rowIndex < diagram.rows.length - 1 && (
                <div className="d-flex justify-content-center py-2">
                  <div className="d-flex flex-column align-items-center" style={{ width: 24 }}>
                    <div
                      style={{
                        width: 0,
                        height: 24,
                        borderLeft: '3px dashed #64748b',
                      }}
                    />
                    <div
                      style={{
                        width: 0,
                        height: 0,
                        borderLeft: '8px solid transparent',
                        borderRight: '8px solid transparent',
                        borderTop: '12px solid #64748b',
                        marginTop: -1,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="text-center mt-4 small text-secondary">
          {roadmap.finalOutcome || 'Follow the roadmap in order and complete the important topic blocks step by step.'}
        </div>
      </div>
    </div>
  );
}

function RoadmapHistoryList({ roadmaps, activeRoadmapId, onSelectRoadmap, onDeleteRoadmap, deletingRoadmapId }) {
  if (!roadmaps.length) return null;

  return (
    <div className="mb-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="fw-semibold mb-0">Roadmap History</h5>
        <span className="text-secondary small">{roadmaps.length} saved roadmap(s)</span>
      </div>

      <div className="d-flex flex-column gap-2">
        {roadmaps.map((roadmap) => (
          <div
            key={roadmap._id}
            className="rounded-4 shadow-sm px-3 py-3"
            style={{
              background: roadmap._id === activeRoadmapId ? '#fdf2f8' : '#ffffff',
              border: roadmap._id === activeRoadmapId ? '1px solid #f9a8d4' : '1px solid #e5e7eb',
            }}
          >
            <div className="d-flex align-items-start justify-content-between gap-3">
              <button
                type="button"
                onClick={() => onSelectRoadmap(roadmap._id)}
                className="btn text-start p-0 border-0 bg-transparent flex-grow-1"
              >
                <div className="fw-semibold" style={{ color: '#111827' }}>
                  {roadmap.title}
                </div>
                <div className="small text-secondary mt-1">
                  {(roadmap.role || roadmap.targetRole) || 'Role roadmap'} - {roadmap.duration || roadmap.estimatedDuration}
                </div>
              </button>

              <div className="position-relative flex-shrink-0">
                <button
                  type="button"
                  className="btn btn-sm rounded-circle border-0"
                  onClick={() => onDeleteRoadmap(roadmap._id)}
                  disabled={deletingRoadmapId === roadmap._id}
                  title="Delete roadmap"
                  style={{
                    width: 34,
                    height: 34,
                    background: deletingRoadmapId === roadmap._id ? '#fef2f2' : '#f8fafc',
                    color: deletingRoadmapId === roadmap._id ? '#b91c1c' : '#64748b',
                  }}
                >
                  {deletingRoadmapId === roadmap._id ? '...' : <MoreHorizontal size={15} />}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RoadmapPage() {
  const [form, setForm] = useState({
    role: 'Frontend Developer',
    level: 'Beginner',
    duration: '3 Months',
  });
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [togglingPhase, setTogglingPhase] = useState(null);
  const [deletingRoadmapId, setDeletingRoadmapId] = useState(null);
  const [activeRoadmapId, setActiveRoadmapId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const load = async () => {
    try {
      setPageLoading(true);
      setErrorMessage('');
      const res = await api.get('/roadmap');
      const nextRoadmaps = res.data || [];
      setRoadmaps(nextRoadmaps);
      setActiveRoadmapId((current) => current || nextRoadmaps[0]?._id || null);
    } catch (error) {
      console.error('Failed to load roadmaps:', error);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const generate = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const res = await api.post('/roadmap/generate', form);
      const createdRoadmap = res.data;
      await load();
      if (createdRoadmap?._id) {
        setActiveRoadmapId(createdRoadmap._id);
      }
    } catch (error) {
      console.error('Failed to generate roadmap:', error);
      setErrorMessage(error?.response?.data?.message || 'Failed to generate roadmap. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const togglePhase = async (roadmapId, phaseIndex) => {
    try {
      setTogglingPhase(`${roadmapId}-${phaseIndex}`);
      setErrorMessage('');
      await api.patch('/roadmap/toggle-phase', { roadmapId, phaseIndex });
      await load();
    } catch (error) {
      console.error('Failed to toggle phase:', error);
      setErrorMessage(error?.response?.data?.message || 'Failed to update roadmap.');
    } finally {
      setTogglingPhase(null);
    }
  };

  const deleteRoadmap = async (roadmapId) => {
    try {
      setDeletingRoadmapId(roadmapId);
      setErrorMessage('');
      await api.delete(`/roadmap/${roadmapId}`);

      const remainingRoadmaps = roadmaps.filter((roadmap) => roadmap._id !== roadmapId);
      setRoadmaps(remainingRoadmaps);

      if (activeRoadmapId === roadmapId) {
        setActiveRoadmapId(remainingRoadmaps[0]?._id || null);
      }
    } catch (error) {
      console.error('Failed to delete roadmap:', error);
      setErrorMessage(error?.response?.data?.message || 'Failed to delete roadmap.');
    } finally {
      setDeletingRoadmapId(null);
    }
  };

  const activeRoadmap = useMemo(
    () => roadmaps.find((roadmap) => roadmap._id === activeRoadmapId) || roadmaps[0] || null,
    [roadmaps, activeRoadmapId],
  );

  return (
    <DashboardLayout title="Roadmap Generator">
      <div className="container-fluid py-3">
        <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
          <div className="card-body p-4 p-lg-5">
            <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">
              <div>
                <div
                  className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill mb-3"
                  style={{ background: 'rgba(236, 72, 153, 0.09)', color: '#be185d' }}
                >
                  <Sparkles size={16} />
                  <span className="fw-semibold small">Roadmap Diagram</span>
                </div>
                <h4 className="fw-bold mb-2">Generate Role Roadmap</h4>
                <p className="text-secondary mb-0">
                  Generate a structured, connected, step-by-step roadmap for any role.
                </p>
              </div>
            </div>

            <div className="row g-3 align-items-center">
              <div className="col-lg-4">
                <input
                  className="form-control rounded-4 border-0 shadow-sm"
                  style={{ backgroundColor: '#f8fafc', minHeight: 52 }}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="Target Role"
                />
              </div>
              <div className="col-lg-3">
                <select
                  className="form-select rounded-4 border-0 shadow-sm"
                  style={{ backgroundColor: '#f8fafc', minHeight: 52 }}
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div className="col-lg-3">
                <select
                  className="form-select rounded-4 border-0 shadow-sm"
                  style={{ backgroundColor: '#f8fafc', minHeight: 52 }}
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                >
                  <option>1 Month</option>
                  <option>3 Months</option>
                  <option>6 Months</option>
                </select>
              </div>
              <div className="col-lg-2">
                <button
                  className="btn w-100 rounded-4 fw-semibold border-0"
                  style={{
                    minHeight: 52,
                    background: 'linear-gradient(90deg, #f472b6, #8b5cf6)',
                    color: '#fff',
                  }}
                  onClick={generate}
                  disabled={loading}
                >
                  {loading ? 'Generating...' : 'Generate Now'}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                className="mt-3 rounded-4 px-3 py-3"
                style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}
              >
                {errorMessage}
              </div>
            )}
          </div>
        </div>

        {pageLoading ? (
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body p-5 text-center text-secondary">Loading roadmaps...</div>
          </div>
        ) : !activeRoadmap ? (
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body p-5 text-center text-secondary">No roadmap yet.</div>
          </div>
        ) : (
          <>
            <div className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body p-4">
                <RoadmapHistoryList
                  roadmaps={roadmaps}
                  activeRoadmapId={activeRoadmapId}
                  onSelectRoadmap={setActiveRoadmapId}
                  onDeleteRoadmap={deleteRoadmap}
                  deletingRoadmapId={deletingRoadmapId}
                />
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body p-4 p-lg-5">
                <div className="d-flex flex-wrap align-items-center gap-3 mb-3 text-secondary small">
                  <span className="d-inline-flex align-items-center gap-2">
                    <Target size={16} />
                    {activeRoadmap.role || activeRoadmap.targetRole}
                  </span>
                  <span className="d-inline-flex align-items-center gap-2">
                    <Flag size={16} />
                    {activeRoadmap.level || form.level}
                  </span>
                  <span className="d-inline-flex align-items-center gap-2">
                    <Clock3 size={16} />
                    {activeRoadmap.duration || form.duration}
                  </span>
                </div>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                  <div>
                    <h3 className="fw-bold mb-2">{activeRoadmap.title}</h3>
                    <p className="text-secondary mb-0" style={{ lineHeight: 1.6 }}>
                      {shortText(
                        activeRoadmap.summary || 'Structured role roadmap with practical milestones and career progression.',
                        140,
                      )}
                    </p>
                  </div>

                </div>
                <div>
                  <RoadmapDiagram roadmap={activeRoadmap} onTogglePhase={togglePhase} togglingPhase={togglingPhase} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
