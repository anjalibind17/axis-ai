import { useEffect, useState } from "react";
import { ChevronRight, MoreHorizontal, Target, Trash2, Upload } from "lucide-react";
import DashboardLayout from "../common/DashboardLayout";
import api from "../../services/api";

const shortenText = (text, maxLength = 80) => {
  if (!text) return "";

  const cleaned = String(text).replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;

  return `${cleaned.slice(0, maxLength - 3).trim()}...`;
};

const sectionStyles = {
  strengths: {
    button: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200",
    panel: "border-emerald-200 bg-emerald-50",
    dot: "bg-emerald-500",
    empty: "No strengths found yet.",
    title: "Strengths",
  },
  gaps: {
    button: "bg-amber-100 text-amber-700 hover:bg-amber-200",
    panel: "border-amber-200 bg-amber-50",
    dot: "bg-amber-500",
    empty: "No gaps found yet.",
    title: "Gaps",
  },
  suggestions: {
    button: "bg-sky-100 text-sky-700 hover:bg-sky-200",
    panel: "border-sky-200 bg-sky-50",
    dot: "bg-sky-500",
    empty: "No suggestions found yet.",
    title: "Suggestions",
  },
};

const getScoreTone = (value) => {
  if (value >= 80) return "text-emerald-600";
  if (value >= 60) return "text-amber-500";
  return "text-rose-500";
};

const getBreakdownItems = (report) => {
  const score = Number(report.score) || 0;
  const breakdown = report.atsBreakdown || {};

  return [
    {
      key: "overall",
      title: "Overall Score",
      value: score,
      note: report.jobMatch?.verdict || report.overallSummary || "Overall resume quality",
    },
    {
      key: "keywords",
      title: "Keywords",
      value: breakdown.keywords ?? Math.max(45, score - 4),
      note: "ATS keyword relevance",
    },
    {
      key: "formatting",
      title: "Formatting",
      value: breakdown.formatting ?? Math.max(40, score - 8),
      note: "Layout and structure",
    },
    {
      key: "readability",
      title: "Readability",
      value: breakdown.readability ?? Math.max(42, score - 6),
      note: "Clarity and scanability",
    },
    {
      key: "jobMatch",
      title: "Job Match",
      value: report.jobMatch?.score ?? score,
      note: report.jobMatch?.note || "Fit for target role",
    },
  ];
};

function MetricCard({ title, value, note }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-gray-800">{title}</p>
      <p className={`mt-3 text-4xl font-bold leading-none ${getScoreTone(value)}`}>
        {value}%
      </p>
      <p className="mt-3 text-xs leading-5 text-gray-500">{note}</p>
    </div>
  );
}

export default function ResumePage() {
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeSections, setActiveSections] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = async () => {
    try {
      const res = await api.get("/resume/reports");
      const items = Array.isArray(res.data) ? res.data : [];

      setReports(items);
      setActiveSections((prev) => {
        const next = { ...prev };

        items.forEach((report) => {
          if (!next[report._id]) {
            next[report._id] = "strengths";
          }
        });

        return next;
      });
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const analyze = async () => {
    if (!file) {
      setErrorMessage("Please select a resume file.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const formData = new FormData();
      formData.append("resume", file);
      formData.append("targetRole", targetRole);

      await api.post("/resume/reports", formData);

      setFile(null);
      await load();
    } catch (err) {
      console.error("Analyze error:", err.response?.data || err.message || err);
      setErrorMessage(err.response?.data?.message || "Analyze failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const setActiveSection = (reportId, section) => {
    setActiveSections((prev) => ({
      ...prev,
      [reportId]: section,
    }));
  };

  const handleDeleteReport = async (reportId) => {
    const confirmed = window.confirm("Delete this resume report?");
    if (!confirmed) return;

    try {
      setDeletingId(reportId);
      await api.delete(`/resume/reports/${reportId}`);
      setMenuOpenId(null);
      await load();
    } catch (error) {
      console.error("Delete report error:", error);
      setErrorMessage(error.response?.data?.message || "Delete failed. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const getItems = (report, section) => {
    if (section === "strengths") return report.strengths || [];
    if (section === "gaps") return report.keywordGaps || [];
    return report.suggestions || [];
  };

  return (
    <DashboardLayout title="Resume Analyzer">
      <div className="space-y-4">
        {errorMessage ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </div>
        ) : null}

        <div className="rounded-2xl border border-gray-200 bg-white px-2 py-4 shadow-sm">
          <div className="grid grid-cols-1 items-end gap-5 lg:grid-cols-[1fr_1fr_0.8fr]">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Target Role
              </label>

              <div className="relative">
                <Target className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="h-10 w-full rounded-xl border border-gray-200 pl-10 pr-3 text-sm text-gray-800 outline-none transition focus:border-pink-400 focus:ring-1 focus:ring-pink-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-600">
                Resume File
              </label>

              <label className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gray-300 px-3 transition hover:border-pink-400">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-pink-500">
                  <Upload className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-700">
                    {file ? file.name : "Upload Resume"}
                  </p>
                </div>

                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="invisible mb-2 block text-sm">Analyze</label>

              <button
                onClick={analyze}
                disabled={loading || !file}
                className="h-10 w-full rounded-xl bg-gradient-to-r from-pink-500 to-pink-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Analyzing..." : "Analyze Now"}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <h2 className="text-lg font-semibold text-gray-900">History</h2>

            <div className="rounded-lg bg-gray-100 px-3 py-1 text-xs text-gray-600">
              Reports {reports.length}
            </div>
          </div>

          <div className="p-4">
            {reports.length > 0 ? (
              <div className="space-y-4">
                {reports.map((report) => {
                  const activeSection = activeSections[report._id] || "strengths";
                  const currentSection = sectionStyles[activeSection];
                  const items = getItems(report, activeSection);

                  return (
                    <div
                      key={report._id}
                      className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                    >
                      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <p className="text-base font-semibold text-gray-900">
                            {report.fileName}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Role: {report.targetRole || "General resume review"}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setMenuOpenId((prev) => (prev === report._id ? null : report._id))
                              }
                              className="rounded-full bg-gray-100 p-2 text-gray-500 transition hover:bg-gray-200 hover:text-gray-700"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {menuOpenId === report._id ? (
                              <div className="absolute right-0 top-11 z-10 min-w-[130px] rounded-2xl border border-gray-200 bg-white p-1 shadow-lg">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReport(report._id)}
                                  disabled={deletingId === report._id}
                                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  {deletingId === report._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            ) : null}
                          </div>

                          <span className="rounded-full bg-gradient-to-r from-pink-500 to-purple-500 px-3 py-1 text-sm font-semibold text-white">
                            Score {report.score}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {["strengths", "gaps", "suggestions"].map((section) => (
                          <button
                            key={section}
                            type="button"
                            onClick={() => setActiveSection(report._id, section)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                              activeSection === section
                                ? sectionStyles[section].button
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                          >
                            {sectionStyles[section].title}
                          </button>
                        ))}
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
                        {getBreakdownItems(report).map((item) => (
                          <MetricCard
                            key={`${report._id}-${item.key}`}
                            title={item.title}
                            value={Math.max(0, Math.min(100, Number(item.value) || 0))}
                            note={item.note}
                          />
                        ))}
                      </div>

                      {(report.improvements || report.suggestions || []).length > 0 ? (
                        <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50 p-4">
                          <div className="mb-3 flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                            <h3 className="text-sm font-semibold text-gray-900">
                              Suggestions
                            </h3>
                          </div>

                          <ul className="space-y-2 text-sm text-gray-700">
                            {(report.improvements?.length
                              ? report.improvements.map((item) =>
                                  typeof item === "string" ? item : item.suggestion
                                )
                              : report.suggestions || []
                            )
                              .slice(0, 6)
                              .map((item, index) => (
                                <li
                                  key={`improvement-${index}`}
                                  className="flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2"
                                >
                                  <ChevronRight className="mt-0.5 h-4 w-4 flex-none text-gray-500" />
                                  <span>{shortenText(item, 140)}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ) : null}

                      <div className={`mt-4 rounded-2xl p-4 ${currentSection.panel}`}>
                        <div className="mb-3 flex items-center gap-2">
                          <div className={`h-2.5 w-2.5 rounded-full ${currentSection.dot}`} />
                          <h3 className="text-sm font-semibold text-gray-900">
                            {currentSection.title}
                          </h3>
                        </div>

                        {items.length > 0 ? (
                          <ul className="space-y-2 text-sm text-gray-700">
                            {items.map((item, index) => (
                              <li
                                key={`${activeSection}-${index}`}
                                className="flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2"
                              >
                                <ChevronRight className="mt-0.5 h-4 w-4 flex-none text-gray-500" />
                                <span>
                                  {activeSection === "suggestions"
                                    ? shortenText(item, 110)
                                    : item}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-gray-500">{currentSection.empty}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center py-6 text-sm text-gray-400">
                Upload resume to see results
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
