export default function EmptyState({ title, text, icon }) {
  return (
    <div className="rounded-[14px] border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center">
      
     
      {/* Title */}
      <h3 className="text-[14px] font-semibold text-slate-800">
        {title}
      </h3>

      {/* Description */}
      <p className="mt-1 text-[12px] text-slate-500 leading-relaxed">
        {text}
      </p>

    </div>
  );
}