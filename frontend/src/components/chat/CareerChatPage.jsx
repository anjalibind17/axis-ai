import { LayoutPanelLeft, MessageSquare, Plus, Send, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import DashboardLayout from "../common/DashboardLayout";
import {
  createChatSession,
  deleteChatSession,
  getChatSessionById,
  getChatSessions,
  sendChatMessage,
} from "../../services/chatApi";

const formatSessionDate = (value) => {
  if (!value) return "Recent";
  return new Date(value).toLocaleDateString();
};

const renderInlineFormat = (text) => {
  const parts = String(text).split(/(\*\*.*?\*\*)/g).filter(Boolean);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return <span key={index}>{part}</span>;
  });
};

const renderAssistantMessage = (text) => {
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
        <div key={index} className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
          <div className="mt-2 h-2 w-2 rounded-full bg-fuchsia-500" />
          <div className="text-[15px] leading-7 text-slate-700">
            {renderInlineFormat(bulletText)}
          </div>
        </div>
      );
    }

    const isHeading =
      line.endsWith(":") || (!line.includes(".") && line.length < 50 && index === 0);

    if (isHeading) {
      return (
        <h3 key={index} className="text-[18px] font-semibold text-slate-900">
          {line.replace(/\*+/g, "")}
        </h3>
      );
    }

    return (
      <p key={index} className="text-[15px] leading-7 text-slate-700">
        {renderInlineFormat(line)}
      </p>
    );
  });
};

export default function CareerChatPage() {
  const [message, setMessage] = useState("");
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [deletingSessionId, setDeletingSessionId] = useState(null);

  const bottomRef = useRef(null);

  const suggestions = [
    "What skills do I need for a data analyst role?",
    "How do I switch careers to UX design?",
  ];

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadSessionById = async (sessionId) => {
    try {
      const sessionResponse = await getChatSessionById(sessionId);
      const fullSession = sessionResponse.session || sessionResponse;
      setActiveSessionId(sessionId);
      setMessages(fullSession.messages || []);
    } catch (error) {
      console.error("Failed to load session:", error);
    }
  };

  const loadSessions = async () => {
    try {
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
      const response = await createChatSession("New Chat");
      const newSession = response.session || response;

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession._id);
      setMessages([]);
      setMessage("");
    } catch (error) {
      console.error("Failed to create new chat:", error);
    }
  };

  const handleSend = async (prefilledText = "") => {
    const text = (prefilledText || message).trim();
    if (!text || loading) return;

    try {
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

      setMessages((prev) => {
        const updated = [...prev];
        if (
          updated.length > 0 &&
          updated[updated.length - 1].role === "assistant"
        ) {
          updated[updated.length - 1] = {
            role: "assistant",
            text: "Sorry, message send nahi hua.",
          };
        } else {
          updated.push({
            role: "assistant",
            text: "Sorry, message send nahi hua.",
          });
        }
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (text) => {
    handleSend(text);
  };

  const handleDeleteSession = async (sessionId) => {
    const shouldDelete = window.confirm("Delete this chat history?");
    if (!shouldDelete) return;

    try {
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
      alert("Chat delete nahi hua.");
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

  return (
    <DashboardLayout title="Career Chat">
      <div className="container-fluid py-4">
        <div
          className={`grid h-[calc(100vh-9.5rem)] grid-cols-1 gap-4 ${
            historyOpen ? "xl:grid-cols-[280px_minmax(0,1fr)]" : "xl:grid-cols-[56px_minmax(0,1fr)]"
          }`}
        >
          {historyOpen ? (
            <aside className="rounded-[24px] border border-slate-200 bg-white p-3 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(false)}
                    className="mt-0.5 rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                    title="Hide history"
                  >
                    <LayoutPanelLeft className="h-4 w-4" />
                  </button>

                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Chat History
                    </h2>
                    <p className="text-xs text-slate-500">
                      Previous conversations
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleNewChat}
                  className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white"
                >
                  <Plus size={15} />
                  New
                </button>
              </div>

              <div className="space-y-2 overflow-y-auto pr-1">
                {sessions.length > 0 ? (
                  sessions.map((session) => (
                    <div
                      key={session._id}
                      className={`group flex items-start gap-2 rounded-2xl border px-3 py-3 transition ${
                        activeSessionId === session._id
                          ? "border-fuchsia-300 bg-fuchsia-50"
                          : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => loadSessionById(session._id)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                          <MessageSquare className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {session.title || "New Chat"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {formatSessionDate(session.updatedAt || session.createdAt)}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSession(session._id)}
                        disabled={deletingSessionId === session._id}
                        className="rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
                        title="Delete chat"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      No chat history yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Start a new conversation and it will appear here.
                    </p>
                  </div>
                )}
              </div>
            </aside>
          ) : (
            <aside className="flex items-start justify-center rounded-[24px] border border-slate-200 bg-white p-2 shadow-sm">
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                title="Show history"
              >
                <LayoutPanelLeft className="h-4 w-4" />
              </button>
            </aside>
          )}

          <section className="flex min-h-0 flex-col rounded-[24px] border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((prev) => !prev)}
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
                  title={historyOpen ? "Hide history" : "Show history"}
                >
                  <LayoutPanelLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h1 className="text-[18px] font-semibold text-slate-900">
                      AI Career Q/A Chat
                    </h1>
                    <p className="text-sm text-slate-500">
                      Get tailored advice and real-time insights
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                  {sessions.length} chats
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-hidden">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-6">
                  <h2 className="mb-5 text-center text-[40px] font-semibold tracking-tight text-slate-900">
                    Ask anything to AI Career Agent
                  </h2>

                  <div className="w-full max-w-3xl space-y-3">
                    {suggestions.map((item, index) => (
                      <button
                        key={index}
                        onClick={() => handleSuggestionClick(item)}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left text-sm text-slate-900 transition hover:bg-slate-50"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-full overflow-y-auto px-6 py-5">
                  <div className="mx-auto max-w-4xl space-y-4">
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex ${
                          msg.role === "user" ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[78%] rounded-3xl px-5 py-4 text-sm leading-7 ${
                            msg.role === "user"
                              ? "bg-slate-900 text-white"
                              : "border border-slate-200 bg-slate-50 text-slate-900"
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

            <div className="border-t border-slate-100 px-5 py-4">
              <div className="mx-auto flex max-w-4xl items-center gap-3">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your question..."
                  className="h-11 flex-1 rounded-full border border-slate-200 bg-white px-5 text-sm outline-none focus:border-fuchsia-300"
                />

                <button
                  onClick={() => handleSend()}
                  disabled={loading}
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white disabled:opacity-60"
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
