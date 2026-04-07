export default function LoadingCards() {
  return (
    <div className="space-y-2">
      {[1, 2].map((item) => (
        <div
          key={item}
          className="h-[42px] animate-pulse rounded-[12px] bg-slate-100"
        />
      ))}
    </div>
  );
}