import DashboardLayout from "../components/common/DashboardLayout";
import {
  FileText,
  Map,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const formatDate = (value) => {
  if (!value) return "Saved";
  return new Date(value).toLocaleDateString();
};

const toolIconStyles = {
  chat: "bg-fuchsia-50 text-fuchsia-600",
  resume: "bg-sky-50 text-sky-600",
  roadmap: "bg-amber-50 text-amber-600",
  interview: "bg-emerald-50 text-emerald-600",
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [recentHistory, setRecentHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const tools = [
    {
      title: "AI Career Q&A Chat",
      subtitle: "Ask career questions",
      button: "Ask Now",
      icon: MessageSquare,
      iconStyle: toolIconStyles.chat,
      path: "/chat",
    },
    {
      title: "AI Resume Analyzer",
      subtitle: "Improve your resume",
      button: "Analyze Now",
      icon: FileText,
      iconStyle: toolIconStyles.resume,
      path: "/resume",
    },
    {
      title: "Career Roadmap Generator",
      subtitle: "Build your roadmap",
      button: "Generate Now",
      icon: Map,
      iconStyle: toolIconStyles.roadmap,
      path: "/roadmap",
    },
    {
      title: "Interview Preparation",
      subtitle: "Mock, coding, HR, and company rounds",
      button: "Start Now",
      icon: Mic,
      iconStyle: toolIconStyles.interview,
      path: "/interview-preparation",
    },
  ];

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      const res = await api.get("/reports/summary");
      const summary = res.data || {};

      const merged = [
        ...(summary.resumeReports || []).map((item) => ({
          id: item._id,
          type: "Resume",
          title: item.fileName || "Resume report",
          subtitle: `Score: ${item.score ?? "--"}`,
          date: item.createdAt,
          path: "/resume",
          deletePath: `/resume/reports/${item._id}`,
        })),
        ...(summary.roadmaps || []).map((item) => ({
          id: item._id,
          type: "Roadmap",
          title: item.title || item.role || "Roadmap",
          subtitle: item.level || "Career path",
          date: item.createdAt,
          path: "/roadmap",
          deletePath: `/roadmap/${item._id}`,
        })),
        ...(summary.interviews || []).map((item) => ({
          id: item._id,
          type: "Interview",
          title: item.role || "Interview session",
          subtitle: item.status || "Saved",
          date: item.createdAt,
          path: "/interview",
          deletePath: `/interview/${item._id}`,
        })),
        ...(summary.chats || []).map((item) => ({
          id: item._id,
          type: "Chat",
          title: item.title || "Chat",
          subtitle: "Career conversation",
          date: item.updatedAt || item.createdAt,
          path: "/chat",
          deletePath: `/chat/sessions/${item._id}`,
        })),
      ]
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
        .slice(0, 8);

      setRecentHistory(merged);
    } catch (error) {
      console.error("Failed to load dashboard history:", error);
      setRecentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (item, event) => {
    event?.preventDefault();
    event?.stopPropagation();

    try {
      setDeletingId(item.id);
      setRecentHistory((current) =>
        current.filter((historyItem) => historyItem.id !== item.id)
      );
      await api.delete(item.deletePath);
      setMenuOpenId(null);
      await loadHistory();
    } catch (error) {
      console.error("Delete failed:", error);
      alert(error.response?.data?.message || "Delete failed");
      await loadHistory();
    } finally {
      setDeletingId(null);
    }
  };

  const getTypeBadgeStyle = (type) => {
    if (type === "Chat") return "bg-fuchsia-50 text-fuchsia-600";
    if (type === "Resume") return "bg-sky-50 text-sky-600";
    if (type === "Roadmap") return "bg-amber-50 text-amber-600";
    return "bg-emerald-50 text-emerald-600";
  };

  return (
    <DashboardLayout title="Dashboard">
      <div className="container-fluid py-3">
        <div className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-4">
            <div className="d-flex align-items-center gap-2 mb-2">
              <Sparkles className="text-dark" size={18} />
              <h4 className="fw-bold mb-0">Available AI Tools</h4>
            </div>

            <p className="text-secondary mb-4">
              Start building and shape your career
            </p>

            <div className="row g-3">
              {tools.map((tool, index) => {
                const Icon = tool.icon;

                return (
                  <div key={index} className="col-md-6 col-xl-3">
                    <div className="border rounded-4 p-3 h-100">
                      <div
                        className={`mb-3 d-inline-flex h-[52px] w-[52px] items-center justify-center rounded-4 ${tool.iconStyle}`}
                      >
                        <Icon size={24} />
                      </div>

                      <h6 className="fw-bold">{tool.title}</h6>
                      <p className="text-muted small mb-3">{tool.subtitle}</p>

                      <button
                        onClick={() => navigate(tool.path)}
                        className="btn btn-dark w-100 rounded-3"
                      >
                        {tool.button}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <h4 className="fw-bold mb-2">Previous History</h4>
                <p className="text-muted small mb-0">
                  Your recent activity from all tools
                </p>
              </div>

              <button
                onClick={() => navigate("/history")}
                className="btn btn-outline-dark btn-sm rounded-3"
              >
                View All
              </button>
            </div>

            {historyLoading ? (
              <div className="text-center text-secondary py-4">
                Loading history...
              </div>
            ) : recentHistory.length > 0 ? (
              <div className="row g-3">
                {recentHistory.map((item) => (
                  <div key={`${item.type}-${item.id}`} className="col-12 col-md-6">
                    <div className="position-relative w-100 rounded-4 border bg-white px-3 py-3 text-start shadow-sm transition">
                      <div className="d-flex align-items-start justify-content-between gap-3">
                        <button
                          type="button"
                          onClick={() => navigate(item.path)}
                          className="flex-1 border-0 bg-transparent p-0 text-start"
                        >
                          <div className="min-w-0">
                            <div className="mb-2 d-flex align-items-center gap-2">
                              <span
                                className={`rounded-full px-3 py-1 text-[11px] font-medium ${getTypeBadgeStyle(
                                  item.type
                                )}`}
                              >
                                {item.type}
                              </span>
                            </div>

                            <h6 className="fw-bold mb-1 text-truncate">
                              {item.title}
                            </h6>
                            <p className="text-muted small mb-1">{item.subtitle}</p>
                            <p className="text-muted small mb-0">
                              {formatDate(item.date)}
                            </p>
                          </div>
                        </button>

                        <div className="position-relative">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              setMenuOpenId((prev) => (prev === item.id ? null : item.id));
                            }}
                            className="rounded-circle border-0 bg-light p-2 text-secondary"
                            title="Options"
                          >
                            <MoreHorizontal size={16} />
                          </button>

                          {menuOpenId === item.id ? (
                            <div
                              className="position-absolute end-0 mt-2 rounded-4 border bg-white p-1 shadow"
                              style={{ minWidth: 130, zIndex: 5 }}
                            >
                              <button
                                type="button"
                                onClick={(event) => handleDelete(item, event)}
                                disabled={deletingId === item.id}
                                className="d-flex w-100 align-items-center gap-2 rounded-3 border-0 bg-transparent px-3 py-2 text-danger"
                              >
                                <Trash2 size={16} />
                                {deletingId === item.id ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-secondary py-4">
                No history yet
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
