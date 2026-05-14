import { MessageSquare, MoreVertical, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useState } from "react";

export default function ChatSidebar({
  chats,
  activeChatId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);

  const handleSelect = (chatId) => {
    setOpenMenuId(null);
    onSelectChat(chatId);
  };

  const handleDelete = (chatId) => {
    setOpenMenuId(null);
    onDeleteChat(chatId);
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/30 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(19rem,86vw)] flex-col border-r border-slate-200 bg-white shadow-xl shadow-slate-200/60 transition-transform duration-300 lg:static lg:z-auto lg:h-screen lg:w-80 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/15">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-black leading-none tracking-tight text-slate-950">
                Axis <span className="text-pink-600">AI</span>
              </h1>
              <p className="mt-1 text-xs font-medium leading-none text-slate-500">
                Career intelligence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-500 shadow-sm transition hover:bg-slate-50 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-3">
          <button
            type="button"
            onClick={onNewChat}
            className="flex w-44 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-400 to-violet-500 px-3 py-2.5 text-sm font-bold text-white shadow-lg shadow-pink-200/60 transition hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
          <p className="mb-2 px-2 text-xs font-bold uppercase tracking-[0.22em] text-slate-400">
            Chat History
          </p>

          <div className="space-y-1.5">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`group relative flex w-full items-center gap-2 rounded-2xl border px-3 py-2 text-left transition ${
                  activeChatId === chat.id
                    ? "border-pink-200 bg-pink-50 shadow-sm"
                    : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelect(chat.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                      activeChatId === chat.id
                        ? "bg-slate-950 text-white"
                        : "bg-slate-100 text-slate-500 group-hover:bg-pink-100 group-hover:text-pink-700"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                  </span>

                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold leading-5 text-slate-800">
                      {chat.title}
                    </span>
                    <span className="block text-xs leading-4 text-slate-400">
                      {chat.messages.length} messages
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenMenuId((currentId) =>
                      currentId === chat.id ? null : chat.id
                    )
                  }
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white hover:text-slate-700"
                  title="Chat options"
                  aria-label="Chat options"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {openMenuId === chat.id && (
                  <div className="absolute right-2 top-10 z-20 w-32 rounded-2xl border border-slate-200 bg-white p-1 shadow-lg shadow-slate-200/70">
                    <button
                      type="button"
                      onClick={() => handleDelete(chat.id)}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
