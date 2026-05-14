import { AlertCircle, Menu, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createChatSession,
  deleteChatSession,
  sendChatMessage,
} from "../../services/chatApi";
import ChatInput from "./ChatInput";
import ChatMessage from "./ChatMessage";
import ChatSidebar from "./ChatSidebar";

const createChat = () => ({
  id: crypto.randomUUID(),
  sessionId: null,
  title: "New career chat",
  messages: [],
});

const normalizeApiMessages = (messages = []) =>
  messages.map((message, index) => ({
    id: `${message.role}-${index}-${message.createdAt || crypto.randomUUID()}`,
    role: message.role,
    text: message.text,
  }));

const getErrorMessage = (error) => {
  if (error?.response?.data?.message) return error.response.data.message;

  if (error?.message === "Network Error") {
    return "Backend connect nahi ho pa raha. Please start the backend on localhost:5000.";
  }

  return "Message send nahi hua. Please try again.";
};

export default function ChatPage() {
  const firstChat = useMemo(() => createChat(), []);
  const [chats, setChats] = useState([firstChat]);
  const [activeChatId, setActiveChatId] = useState(firstChat.id);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const bottomRef = useRef(null);

  const activeChat = chats.find((chat) => chat.id === activeChatId) || chats[0];
  const messages = activeChat?.messages || [];

  const suggestions = [
    "Create a 30-day roadmap for frontend developer jobs",
    "Help me answer: tell me about yourself",
  ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const updateChat = (chatId, updater) => {
    setChats((currentChats) =>
      currentChats.map((chat) =>
        chat.id === chatId ? updater(chat) : chat
      )
    );
  };

  const updateActiveChat = (updater) => updateChat(activeChatId, updater);

  const handleNewChat = () => {
    const chat = createChat();
    setChats((currentChats) => [chat, ...currentChats]);
    setActiveChatId(chat.id);
    setInput("");
    setSidebarOpen(false);
  };

  const handleSelectChat = (chatId) => {
    setActiveChatId(chatId);
    setSidebarOpen(false);
  };

  const handleDeleteChat = async (chatId) => {
    const chatToDelete = chats.find((chat) => chat.id === chatId);

    if (chatToDelete?.sessionId) {
      try {
        await deleteChatSession(chatToDelete.sessionId);
      } catch (error) {
        console.error("Failed to delete chat session:", error);
        setErrorMessage(getErrorMessage(error));
        return;
      }
    }

    setChats((currentChats) => {
      const remainingChats = currentChats.filter((chat) => chat.id !== chatId);

      if (remainingChats.length === 0) {
        const freshChat = createChat();
        setActiveChatId(freshChat.id);
        return [freshChat];
      }

      if (activeChatId === chatId) {
        setActiveChatId(remainingChats[0].id);
      }

      return remainingChats;
    });
  };

  const ensureBackendSession = async (chatId, firstMessage) => {
    const chat = chats.find((currentChat) => currentChat.id === chatId);
    if (chat?.sessionId) return chat.sessionId;

    const response = await createChatSession(firstMessage.slice(0, 42) || "New Chat");
    const session = response.session || response;

    updateChat(chatId, (currentChat) => ({
      ...currentChat,
      sessionId: session._id,
      title: session.title || currentChat.title,
    }));

    return session._id;
  };

  const handleSend = async (prefilledMessage) => {
    const text = (prefilledMessage || input).trim();
    if (!text || isTyping) return;

    const chatId = activeChatId;
    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text,
    };

    setErrorMessage("");
    updateChat(chatId, (chat) => ({
      ...chat,
      title: chat.messages.length === 0 ? text.slice(0, 42) : chat.title,
      messages: [...chat.messages, userMessage],
    }));

    setInput("");
    setIsTyping(true);

    try {
      const sessionId = await ensureBackendSession(chatId, text);
      const response = await sendChatMessage(sessionId, text);
      const apiSession = response.session;

      updateChat(chatId, (chat) => {
        if (apiSession?.messages) {
          return {
            ...chat,
            sessionId: apiSession._id || sessionId,
            title: apiSession.title || chat.title,
            messages: normalizeApiMessages(apiSession.messages),
          };
        }

        return {
          ...chat,
          messages: [
            ...chat.messages,
            {
              id: crypto.randomUUID(),
              role: "assistant",
              text: response.reply || "I am here. How can I help?",
            },
          ],
        };
      });
    } catch (error) {
      console.error("Failed to send chat message:", error);
      const readableError = getErrorMessage(error);
      setErrorMessage(readableError);

      updateChat(chatId, (chat) => ({
        ...chat,
        messages: [
          ...chat.messages,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: `Sorry, ${readableError}`,
          },
        ],
      }));
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-950">
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="relative z-10 flex h-16 items-center justify-between border-b border-slate-100 bg-white px-4 shadow-sm sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 flex-col justify-center leading-none">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] leading-none text-pink-600">
                Axis AI
              </p>
              <h2 className="truncate text-xl font-black leading-none tracking-tight text-slate-950 sm:text-2xl">
                AI Career Chat
              </h2>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-pink-100 bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-700 sm:flex">
            <Sparkles className="h-4 w-4" />
            Premium Assistant
          </div>
        </header>

        {errorMessage && (
          <div className="relative z-10 mx-4 mt-3 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 sm:mx-5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <section className="relative z-10 min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="mx-auto flex min-h-full max-w-4xl flex-col">
            {messages.length === 0 ? (
              <div className="flex flex-1 items-center">
                <div className="mx-auto grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                    {suggestions.map((suggestion) => (
                      <button
                        type="button"
                        key={suggestion}
                        onClick={() => handleSend(suggestion)}
                        className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-semibold leading-5 text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-pink-200 hover:bg-pink-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {messages.map((message) => (
                  <ChatMessage key={message.id} message={message} />
                ))}

                {isTyping && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-500 shadow-sm">
                      AI is typing...
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </section>

        <div className="relative z-10">
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={() => handleSend()}
            disabled={isTyping}
          />
        </div>
      </main>
    </div>
  );
}
