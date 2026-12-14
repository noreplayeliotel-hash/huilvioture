// Logo texte LUBRIPLUS (aucune image) : utilisé dans le back-office et les documents
export default function Wordmark({ size = "md", light = false, sub }) {
  const s = { sm: "text-xl", md: "text-[26px]", lg: "text-4xl" }[size];
  return (
    <span className="inline-flex flex-col leading-none">
      <span className={`font-display ${s} font-bold uppercase tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        Lubri<span className="text-brand-500">plus</span>
      </span>
      {sub && <span className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] ${light ? "text-white/50" : "text-slate-500"}`}>{sub}</span>}
    </span>
  );
}
