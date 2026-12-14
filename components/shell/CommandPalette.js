"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft, ShoppingCart, Users, Package, FileText, Factory, UserCog, ArrowRight } from "lucide-react";

const GROUPS = {
  pages: { label: "Pages", icon: ArrowRight },
  orders: { label: "Commandes", icon: ShoppingCart },
  quotes: { label: "Devis", icon: FileText },
  customers: { label: "Clients", icon: Users },
  products: { label: "Produits", icon: Package },
  suppliers: { label: "Fournisseurs", icon: Factory },
  users: { label: "Équipe", icon: UserCog },
};

// Recherche globale (Ctrl/⌘ + K) : pages du menu + commandes, clients, produits, devis…
export default function CommandPalette({ open, onClose, nav }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState({});
  const [sel, setSel] = useState(0);
  const input = useRef(null);

  useEffect(() => {
    if (open) { setQ(""); setRes({}); setSel(0); setTimeout(() => input.current?.focus(), 10); }
  }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 2) { setRes({}); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : {}))
        .then((d) => setRes(d.results || {}))
        .catch(() => {});
    }, 180);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, open]);

  const flat = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pages = nav.filter((i) => i.href && (!s || i.label.toLowerCase().includes(s))).slice(0, s ? 6 : 8)
      .map((i) => ({ group: "pages", title: i.label, href: i.href }));
    const out = [...pages];
    for (const g of Object.keys(GROUPS)) if (g !== "pages") for (const r of res[g] || []) out.push({ group: g, ...r });
    return out;
  }, [q, res, nav]);

  useEffect(() => setSel(0), [flat.length]);
  if (!open) return null;

  const go = (r) => { if (!r) return; onClose(); router.push(r.href); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((x) => Math.min(flat.length - 1, x + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel((x) => Math.max(0, x - 1)); }
    if (e.key === "Enter") { e.preventDefault(); go(flat[sel]); }
    if (e.key === "Escape") onClose();
  };

  let last = null;
  return (
    <div className="no-print fixed inset-0 z-[60] flex items-start justify-center bg-ink-950/60 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-2xl overflow-hidden rounded-md bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4">
          <Search size={18} className="text-slate-400" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            placeholder="Rechercher une commande, un client, un produit, une page…"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400" />
          <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">ÉCHAP</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto py-2">
          {flat.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">{q.length < 2 ? "Tapez au moins 2 caractères" : "Aucun résultat"}</p>}
          {flat.map((r, i) => {
            const head = r.group !== last ? GROUPS[r.group] : null;
            last = r.group;
            const Icon = GROUPS[r.group].icon;
            return (
              <div key={r.group + r.href + i}>
                {head && <p className="px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">{head.label}</p>}
                <button onMouseEnter={() => setSel(i)} onClick={() => go(r)}
                  className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm ${i === sel ? "bg-brand-50" : ""}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded ${i === sel ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-500"}`}><Icon size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink-900">{r.title}</span>
                    {r.sub && <span className="block truncate text-xs text-slate-500">{r.sub}</span>}
                  </span>
                  {r.meta && <span className="shrink-0 text-xs font-semibold text-slate-500">{r.meta}</span>}
                  {i === sel && <CornerDownLeft size={14} className="shrink-0 text-brand-500" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex gap-4 border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-400">
          <span>↑ ↓ naviguer</span><span>↵ ouvrir</span><span>Ctrl / ⌘ + K pour ouvrir partout</span>
        </div>
      </div>
    </div>
  );
}
