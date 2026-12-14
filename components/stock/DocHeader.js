import PrintButton from "@/components/PrintButton";

export function DocShell({ children }) {
  return (
    <>
      <div className="no-print mx-auto mb-4 flex max-w-4xl justify-end px-4"><PrintButton /></div>
      <div className="mx-auto max-w-4xl bg-white p-10 shadow print:shadow-none">{children}</div>
    </>
  );
}

export function DocHeader({ s, title, number, lines = [] }) {
  return (
    <div className="flex items-start justify-between border-b-4 border-brand-500 pb-6">
      <div>
        <p className="font-display text-3xl font-bold uppercase text-ink-900">{s.companyName}</p>
        <p className="text-sm text-slate-500">{s.address}</p>
        <p className="text-sm text-slate-500">{s.phone} · {s.email}</p>
      </div>
      <div className="text-right">
        <p className="font-display text-2xl font-bold uppercase text-brand-600">{title}</p>
        <p className="font-mono font-semibold">{number}</p>
        {lines.map((l) => <p key={l} className="text-sm text-slate-500">{l}</p>)}
      </div>
    </div>
  );
}

export function Signatures({ labels }) {
  return (
    <div className="mt-12 grid grid-cols-2 gap-10 text-sm">
      {labels.map((l) => <div key={l}><p className="label">{l}</p><div className="mt-2 h-20 border border-dashed border-slate-300" /></div>)}
    </div>
  );
}
