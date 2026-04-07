import { ChevronDown, MoreHorizontal, Trash2 } from "lucide-react";
import { useState } from "react";

export default function ItemCard({
  title,
  subtitle,
  details = [],
  onDelete,
  deleting = false,
}) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const visibleDetails = (details || []).filter(Boolean);

  return (
    <div className="rounded-[14px] border border-slate-100 bg-gradient-to-r from-white via-slate-50 to-slate-50/80 shadow-sm transition-all duration-300 hover:border-slate-200 hover:shadow">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
        className="flex items-center justify-between gap-3 px-3 py-3"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-slate-900">
            {title}
          </p>

          {subtitle ? (
            <p className="truncate text-[11px] text-slate-500">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              className="rounded-full bg-white p-1.5 text-slate-400 shadow-sm transition hover:text-slate-700"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen ? (
              <div className="absolute right-0 top-10 z-10 min-w-[120px] rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setMenuOpen(false);
                    onDelete?.();
                  }}
                  disabled={deleting}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[12px] font-medium text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            ) : null}
          </div>

          <div className="shrink-0 rounded-full bg-white p-1 text-slate-400 shadow-sm transition">
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                expanded ? "rotate-180 text-slate-700" : ""
              }`}
            />
          </div>
        </div>
      </div>

      {expanded ? (
        <div className="border-t border-slate-100 px-3 py-3">
          {visibleDetails.length > 0 ? (
            <ul className="space-y-2 text-[12px] leading-5 text-slate-600">
              {visibleDetails.map((detail, index) => (
                <li
                  key={`${detail}-${index}`}
                  className="rounded-xl bg-white px-3 py-2"
                >
                  {detail}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-slate-500">
              No extra details available.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
