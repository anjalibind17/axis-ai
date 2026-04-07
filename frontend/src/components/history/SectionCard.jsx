export default function SectionCard({ title, icon, count, children }) {
  return (
    <div className="rounded-[18px] border border-slate-100 bg-white shadow-sm">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b px-3 py-3">
        
        <div className="flex items-center gap-3">
          
          {/* Icon */}
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            {icon}
          </div>

          {/* TEXT */}
          <div>
            {/* 🔥 MAIN HEADING BIG */}
            <h2 className="text-[16px] md:text-[17px] font-semibold text-slate-900 tracking-tight">
              {title}
            </h2>

            {/* SUBTEXT */}
            <p className="text-[11px] text-slate-500">
              {count} items
            </p>
          </div>

        </div>

      </div>

      {/* Content */}
      <div className="p-3 space-y-2 max-h-[240px] overflow-y-auto">
        {children}
      </div>

    </div>
  );
}