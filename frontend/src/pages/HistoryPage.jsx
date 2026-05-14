import { FileText, Map, MessageSquare, Mic, MoreHorizontal, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/common/DashboardLayout";
import api from "../services/api";

const formatDate = (value) => {
  if (!value) return "Saved";
  return new Date(value).toLocaleDateString();
};

const typeConfig = {
  Resume: {
    icon: FileText,
    color: "bg-emerald-50 text-emerald-600",
    path: "/resume",
  },
  Roadmap: {
    icon: Map,
    color: "bg-amber-50 text-amber-600",
    path: "/roadmap",
  },
  Interview: {
    icon: Mic,
    color: "bg-sky-50 text-sky-600",
    path: "/interview",
  },
  Chat: {
    icon: MessageSquare,
    color: "bg-fuchsia-50 text-fuchsia-600",
    path: "/chat",
  },
};

export default function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get("/reports/summary");
      const summary = res.data || {};

      const merged = [
        ...(summary.resumeReports || []).map((item) => ({
          _id: item._id,
          type: "Resume",
          title: item.fileName || "Resume report",
          subtitle: `Score: ${item.score ?? "--"}`,
          meta: item.targetRole ? `Target role: ${item.targetRole}` : "Resume analysis",
          date: item.createdAt,
          deletePath: `/resume/reports/${item._id}`,
        })),
        ...(summary.roadmaps || []).map((item) => ({
          _id: item._id,
          type: "Roadmap",
          title: item.title || item.role || "Roadmap",
          subtitle: item.level || "Career path",
          meta: item.duration ? `Duration: ${item.duration}` : "Generated roadmap",
          date: item.createdAt,
          deletePath: `/roadmap/${item._id}`,
        })),
        ...(summary.interviews || []).map((item) => ({
          _id: item._id,
          type: "Interview",
          title: item.role || "Interview session",
          subtitle: item.status || "Saved",
          meta: item.type ? `Type: ${item.type}` : "Mock interview",
          date: item.createdAt,
          deletePath: `/interview/${item._id}`,
        })),
        ...(summary.chats || []).map((item) => ({
          _id: item._id,
          type: "Chat",
          title: item.title || "Chat",
          subtitle: "Career conversation",
          meta: item.updatedAt ? `Updated: ${formatDate(item.updatedAt)}` : "Saved chat",
          date: item.updatedAt || item.createdAt,
          deletePath: `/chat/sessions/${item._id}`,
        })),
      ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

      setItems(merged);
    } catch (error) {
      console.error("Failed to load history:", error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;

    return items.filter((item) =>
      [item.type, item.title, item.subtitle, item.meta]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalized))
    );
  }, [items, query]);

  const handleDelete = async (item, event) => {
    event?.preventDefault();
    event?.stopPropagation();

    try {
      setDeletingId(item._id);
      setItems((current) =>
        current.filter((historyItem) => historyItem._id !== item._id)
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

  return (
    <DashboardLayout title="My History">
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto w-full max-w-7xl px-6 py-6">
          <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">My History</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Resume, chat, roadmap, and interview history in one place
                </p>
              </div>

              <div className="relative w-full lg:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search history..."
                  className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none focus:border-fuchsia-300"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-[82px] animate-pulse rounded-[20px] bg-slate-100"
                  />
                ))}
              </div>
            ) : filteredItems.length > 0 ? (
              <div className="space-y-3">
                {filteredItems.map((item) => {
                  const config = typeConfig[item.type];
                  const Icon = config.icon;

                  return (
                    <div
                      key={`${item.type}-${item._id}`}
                      className="flex items-center gap-4 rounded-[20px] border border-slate-200 bg-slate-50 px-4 py-4 transition hover:border-slate-300 hover:bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(config.path)}
                        className="flex min-w-0 flex-1 items-center gap-4 text-left"
                      >
                        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${config.color}`}>
                          <Icon className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
                              {item.type}
                            </span>
                            <span className="text-[12px] text-slate-400">
                              {formatDate(item.date)}
                            </span>
                          </div>

                          <p className="truncate text-sm font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {item.subtitle}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {item.meta}
                          </p>
                        </div>
                      </button>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setMenuOpenId((prev) => (prev === item._id ? null : item._id));
                          }}
                          className="rounded-full bg-white p-2 text-slate-500 shadow-sm transition hover:text-slate-800"
                          title="Options"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {menuOpenId === item._id ? (
                          <div className="absolute right-0 top-11 z-10 min-w-[120px] rounded-2xl border border-slate-200 bg-white p-1 shadow-lg">
                            <button
                              type="button"
                              onClick={(event) => handleDelete(item, event)}
                              disabled={deletingId === item._id}
                              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Trash2 className="h-4 w-4" />
                              {deletingId === item._id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[20px] border border-dashed border-slate-200 bg-slate-50 px-4 py-12 text-center">
                <p className="text-base font-medium text-slate-700">No history found</p>
                <p className="mt-1 text-sm text-slate-500">
                  Search something else or start using the tools to save activity here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
