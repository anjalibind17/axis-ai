import { Bot, User } from "lucide-react";

const renderInlineFormat = (text) => {
  const parts = String(text).split(/(\*\*.*?\*\*)/g).filter(Boolean);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-slate-950">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return <span key={index}>{part.replace(/\*/g, "")}</span>;
  });
};

const renderAssistantText = (text) => {
  const lines = String(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    const bulletMatch = line.match(/^[-*]\s+(.+)$/);
    const numberedMatch = line.match(/^(\d+)\.\s+(.+)$/);

    if (bulletMatch || numberedMatch) {
      const bulletText = bulletMatch?.[1] || numberedMatch?.[2];

      return (
        <div key={index} className="flex items-start gap-3">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pink-500" />
          <p className="m-0 flex-1">{renderInlineFormat(bulletText)}</p>
        </div>
      );
    }

    const cleanLine = line.replace(/\*+/g, "");
    const isHeading =
      line.endsWith(":") ||
      (index === 0 && cleanLine.length < 72 && !cleanLine.endsWith("."));

    if (isHeading) {
      return (
        <h3 key={index} className="m-0 text-base font-bold leading-6 text-slate-950">
          {cleanLine}
        </h3>
      );
    }

    return (
      <p key={index} className="m-0">
        {renderInlineFormat(line)}
      </p>
    );
  });
};

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-pink-700 shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm sm:max-w-[72%] ${
          isUser
            ? "rounded-br-md bg-slate-950 text-white shadow-slate-900/15"
            : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
        }`}
      >
        {isUser ? (
          <div className="whitespace-pre-wrap">{message.text}</div>
        ) : (
          <div className="space-y-3">{renderAssistantText(message.text)}</div>
        )}
      </div>

      {isUser && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
