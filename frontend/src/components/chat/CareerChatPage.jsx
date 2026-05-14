import {
  AlertCircle,
  Clock3,
  LayoutPanelLeft,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import DashboardLayout from "../common/DashboardLayout";
import {
  createChatSession,
  deleteChatSession,
  getChatSessionById,
  getChatSessions,
  sendChatMessage,
} from "../../services/chatApi";

const isDesktopViewport = () =>
  typeof window !== "undefined" ? window.innerWidth >= 1280 : true;

const formatSessionDate = (value) => {
  if (!value) return "Recent";
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

const getApiErrorMessage = (error) => {
  if (error?.response?.data?.message) return error.response.data.message;

  if (error?.message === "Network Error") {
    return "Backend connect nahi ho pa raha. Please make sure backend server is running on localhost:5000.";
  }

  return "Something went wrong. Please try again.";
};

const renderInlineFormat = (text) => {
  const parts = String(text).split(/(\*\*.*?\*\*)/g).filter(Boolean);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-inherit">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return <span key={index}>{part}</span>;
  });
};

const renderAssistantMessage = (text) => {
  if (text === "Typing...") {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-500" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-500 [animation-delay:120ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-500 [animation-delay:240ms]" />
      </div>
    );
  }

  const lines = String(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    const isBullet =
      line.startsWith("- ") || line.startsWith("* ") || /^\d+\.\s/.test(line);

    if (isBullet) {
      const bulletText = line.replace(/^(- |\* |\d+\.\s)/, "");

      return (
        <div key={index} className="flex items-start gap-3">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
          <div>{renderInlineFormat(bulletText)}</div>
        </div>
      );
    }

    const isHeading =
      line.endsWith(":") ||
      (!line.includes(".") && line.length < 54 && index === 0);

    if (isHeading) {
      return (
        <h3 key={index} className="text-base font-bold text-slate-950">
          {line.replace(/\*+/g, "")}
        </h3>
      );
    }

    return <p key={index}>{renderInlineFormat(line)}</p>;
  });
};

export default function CareerChatPage() {
  const [message, setMessage] = useState("");
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(isDesktopViewport);
  const [deletingSessionId, setDeletingSessionId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const bottomRef = useRef(null);

  const suggestions = [
    "Create a 30-day roadmap for frontend developer jobs",
    "How should I answer: tell me about yourself?",
    "Which skills should I learn for data analyst roles?",
  ];

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadSessionById = async (sessionId) => {
    try {
      setErrorMessage("");
      const sessionResponse = await getChatSessionById(sessionId);
      const fullSession = sessionResponse.session || sessionResponse;
      setActiveSessionId(sessionId);
      setMessages(fullSession.messages || []);

      if (!isDesktopViewport()) setHistoryOpen(false);
    } catch (error) {
      console.error("Failed to load session:", error);
      setErrorMessage(getApiErrorMessage(error));
    }
  };

  const loadSessions = async () => {
    try {
      setErrorMessage("");
      const response = await getChatSessions();
      const allSessions = response.sessions || response || [];

      setSessions(allSessions);

      if (allSessions.length > 0) {
        await loadSessionById(allSessions[0]._id);
      } else {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (error) {
      console.error("Failed to load sessions:", error);
      setErrorMessage(getApiErrorMessage(error));
    }
  };

  const ensureSession = async () => {
    if (activeSessionId) return activeSessionId;

    const response = await createChatSession("New Chat");
    const newSession = response.session || response;

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession._id);
    setMessages([]);

    return newSession._id;
  };

  const handleNewChat = async () => {
    try {
      setErrorMessage("");
      const response = await createChatSession("New Chat");
      const newSession = response.session || response;

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession._id);
      setMessages([]);
      setMessage("");

      if (!isDesktopViewport()) setHistoryOpen(false);
    } catch (error) {
      console.error("Failed to create new chat:", error);
      setErrorMessage(getApiErrorMessage(error));
    }
  };

  const handleSend = async (prefilledText = "") => {
    const text = (prefilledText || message).trim();
    if (!text || loading) return;

    try {
      setErrorMessage("");
      setLoading(true);

      const sessionId = await ensureSession();

      setMessages((prev) => [
        ...prev,
        { role: "user", text },
        { role: "assistant", text: "Typing..." },
      ]);

      setMessage("");

      const response = await sendChatMessage(sessionId, text);

      if (response.session?.messages) {
        setMessages(response.session.messages);
      } else if (response.reply) {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: response.reply,
          };
          return updated;
        });
      }

      const sessionsResponse = await getChatSessions();
      const updatedSessions = sessionsResponse.sessions || sessionsResponse || [];
      setSessions(updatedSessions);
    } catch (error) {
      console.error("Failed to send message:", error);
      const readableError = getApiErrorMessage(error);
      setErrorMessage(readableError);

      setMessages((prev) => {
        const updated = [...prev];
        const fallback = `Sorry, message send nahi hua. ${readableError}`;

        if (updated.at(-1)?.role === "assistant") {
          updated[updated.length - 1] = {
            role: "assistant",
            text: fallback,
          };
        } else {
          updated.push({ role: "assistant", text: fallback });
        }

        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      setErrorMessage("");
      setDeletingSessionId(sessionId);
      await deleteChatSession(sessionId);

      const updatedSessions = sessions.filter((session) => session._id !== sessionId);
      setSessions(updatedSessions);

      if (activeSessionId === sessionId) {
        if (updatedSessions.length > 0) {
          await loadSessionById(updatedSessions[0]._id);
        } else {
          setActiveSessionId(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setDeletingSessionId(null);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const historyPanel = (
    <aside className="flex h-full min-h-0 flex-col rounded-[28px] border border-white/70 bg-white/85 p-3 shadow-[0_24px_70px_rgba(15,23,42,0.12)] backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-600">
            Workspace
          </p>
          <h2 className="text-lg font-black tracking-tight text-slate-950">
            Chat History
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setHistoryOpen(false)}
          className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 xl:hidden"
          title="Close history"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <button
        onClick={handleNewChat}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5"
      >
        <Plus size={16} />
        New Chat
      </button>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {sessions.length > 0 ? (
          sessions.map((session) => (
            <div
              key={session._id}
              className={`group flex items-start gap-2 rounded-3xl border p-2.5 transition ${
                activeSessionId === session._id
                  ? "border-cyan-200 bg-cyan-50/90 shadow-sm"
                  : "border-slate-200 bg-white/75 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => loadSessionById(session._id)}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                  <MessageSquare className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-950">
                    {session.title || "New Chat"}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock3 className="h-3.5 w-3.5" />
                    {formatSessionDate(session.updatedAt || session.createdAt)}
                  </p>
                </div>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => handleDeleteSession(session._id)}
                  disabled={deletingSessionId === session._id}
                  className="rounded-2xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
                  title="Delete chat"
                >
                  {deletingSessionId === session._id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MoreHorizontal className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
            <p className="text-sm font-bold text-slate-800">No chats yet</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Start with a career question and your history will appear here.
            </p>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <DashboardLayout title="Career Chat">
      <div className="relative min-h-[calc(100vh-7rem)] overflow-hidden rounded-[32px] bg-[radial-gradient(circle_at_10%_10%,rgba(6,182,212,0.16),transparent_28%),radial-gradient(circle_at_90%_0%,rgba(236,72,153,0.12),transparent_28%),linear-gradient(135deg,#f8fafc_0%,#eef6ff_100%)] p-3 sm:p-4 lg:p-5">
        <div className="absolute inset-x-8 top-5 h-24 rounded-full bg-white/45 blur-3xl" />

        {historyOpen && (
          <button
            type="button"
            aria-label="Close chat history"
            onClick={() => setHistoryOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-sm xl:hidden"
          />
        )}

        <div
          className={`fixed bottom-3 left-3 top-3 z-40 w-[min(22rem,calc(100vw-1.5rem))] transition-transform duration-300 xl:hidden ${
            historyOpen ? "translate-x-0" : "-translate-x-[115%]"
          }`}
        >
          {historyPanel}
        </div>

        <div
          className={`relative grid min-h-[calc(100vh-8.5rem)] gap-4 ${
            historyOpen
              ? "xl:grid-cols-[320px_minmax(0,1fr)]"
              : "xl:grid-cols-[minmax(0,1fr)]"
          }`}
        >
          <div className="hidden xl:block">{historyOpen ? historyPanel : null}</div>

          <section className="flex min-h-0 flex-col overflow-hidden rounded-[30px] border border-white/70 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.13)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5 lg:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((prev) => !prev)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
                  title={historyOpen ? "Hide history" : "Show history"}
                >
                  {historyOpen ? (
                    <LayoutPanelLeft className="h-4 w-4" />
                  ) : (
                    <Menu className="h-4 w-4" />
                  )}
                </button>

                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/15">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="truncate text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
                      AI Career Q/A Chat
                    </h1>
                    <p className="hidden text-sm text-slate-500 sm:block">
                      Career advice, interview prep, roadmaps, and job-search clarity.
                    </p>
                  </div>
                </div>
              </div>

              <span className="rounded-full border border-cyan-100 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-700">
                {sessions.length} chats
              </span>
            </div>

            {errorMessage && (
              <div className="mx-4 mt-4 flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:mx-5 lg:mx-6">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-hidden">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
                  <div className="mx-auto w-full max-w-4xl">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white bg-white/75 px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-500 shadow-sm">
                      <Sparkles className="h-4 w-4 text-cyan-500" />
                      Career Copilot
                    </div>

                    <h2 className="max-w-3xl text-3xl font-black tracking-tight text-slate-950 sm:text-5xl">
                      Ask sharper questions. Get a clearer career plan.
                    </h2>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                      Try interview answers, learning paths, resume direction, or a
                      practical next-step plan for your target role.
                    </p>

                    <div className="mt-7 grid gap-3 md:grid-cols-3">
                      {suggestions.map((item, index) => (
                        <button
                          key={index}
                          onClick={() => handleSend(item)}
                          className="group rounded-3xl border border-slate-200 bg-white/80 p-4 text-left text-sm font-semibold leading-6 text-slate-800 shadow-sm transition hover:-translate-y-1 hover:border-cyan-200 hover:bg-white hover:shadow-lg"
                        >
                          <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-950 text-white transition group-hover:bg-cyan-600">
                            {index + 1}
                          </span>
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full overflow-y-auto px-4 py-5 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-4xl space-y-5">
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex items-end gap-3 ${
                          msg.role === "user" ? "justify-end" : "justify-start"
                        }`}
                      >
                        {msg.role === "assistant" && (
                          <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700 sm:flex">
                            <Sparkles className="h-4 w-4" />
                          </div>
                        )}

                        <div
                          className={`max-w-[88%] rounded-[26px] px-4 py-3 text-sm leading-7 sm:max-w-[78%] sm:px-5 sm:py-4 ${
                            msg.role === "user"
                              ? "rounded-br-md bg-slate-950 text-white shadow-lg shadow-slate-950/15"
                              : "rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm"
                          }`}
                        >
                          {msg.role === "assistant" ? (
                            <div className="space-y-3">
                              {renderAssistantMessage(msg.text)}
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap">{msg.text}</div>
                          )}
                        </div>
                      </div>
                    ))}
                    <div ref={bottomRef} />
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 bg-white/70 px-3 py-3 sm:px-5 sm:py-4">
              <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-[26px] border border-slate-200 bg-white p-2 shadow-[0_16px_50px_rgba(15,23,42,0.08)] focus-within:border-cyan-300">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your question..."
                  rows={1}
                  className="max-h-32 min-h-11 flex-1 resize-none border-0 bg-transparent px-3 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />

                <button
                  onClick={() => handleSend()}
                  disabled={loading || !message.trim()}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  title="Send message"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
