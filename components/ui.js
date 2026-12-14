"use client";
import { useEffect } from "react";
import { X, Loader2, Inbox, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import Sparkline from "./Sparkline";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/constants";

export function Spinner({ className = "" }) {
  return <Loader2 className={`animate-spin ${className}`} size={18} />;
}

export function Loading({ label = "Chargement…" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
      <Spinner /> {label}
    </div>
  );
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>;
}

export function Empty({ label = "Aucun élément", children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-slate-400">
      <Inbox size={36} strokeWidth={1.4} />
      <p className="text-sm">{label}</p>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-[28px] font-bold uppercase leading-none tracking-wide text-ink-900">{title}</h1>
        <span className="mt-2 block h-[3px] w-10 bg-brand-500" />
        {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="no-print flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Field({ label, children, className = "", hint }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, children, size = "max-w-2xl", footer }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`card my-8 w-full shadow-2xl ${size}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-ink-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Fermer">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, color: "bg-slate-100 text-slate-600" };
  return <span className={`badge ${s.color}`}>{s.label}</span>;
}

export function PayBadge({ status }) {
  const s = PAYMENT_STATUS[status] || { label: status, color: "bg-slate-100" };
  return <span className={`badge ${s.color}`}>{s.label}</span>;
}

const TONES = {
  brand: "#e4581c", blue: "#2563eb", green: "#16a34a", purple: "#7c3aed",
  red: "#dc2626", amber: "#b45309", slate: "#475569", cyan: "#0891b2",
};

/* Carte de chiffre : style sobre, évolution en %, mini-courbe (trend) et barre de taux (progress) en option.
   inverse : une hausse est mauvaise (dépenses, impayés…) */
export function StatCard({ label, value, sub, icon: Icon, tone = "brand", delta, vs, inverse = false, trend, trendFormat, progress, wide = false }) {
  const color = TONES[tone] || TONES.brand;
  const hasDelta = delta !== undefined && delta !== null && isFinite(delta);
  const flat = hasDelta && Math.abs(delta) < 0.5;
  const good = flat ? null : inverse ? delta < 0 : delta >= 0;
  const chip = good === null ? "bg-slate-100 text-slate-600" : good ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700";
  return (
    <div className={`flex min-w-0 flex-col border border-ink-100 bg-white ${wide ? "col-span-2" : ""}`}>
      <div className="px-4 pt-4">
        <p className="flex items-center gap-1.5 text-[13px] font-medium text-slate-500">
          {Icon && <Icon size={14} className="shrink-0 text-slate-400" />}
          <span className="truncate">{label}</span>
        </p>
        <p className="mt-1.5 truncate font-display text-[20px] font-bold sm:text-[26px] leading-none tracking-tight text-ink-900 tabular-nums">{value}</p>
        <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 ${hasDelta || sub ? "min-h-[22px]" : ""} ${trend || progress ? "" : "pb-4"}`}>
          {hasDelta && (
            <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 font-semibold tabular-nums ${chip}`}>
              {flat ? <Minus size={13} strokeWidth={2.5} /> : delta >= 0 ? <ArrowUpRight size={13} strokeWidth={2.5} /> : <ArrowDownRight size={13} strokeWidth={2.5} />}
              {Math.abs(delta).toFixed(1).replace(".", ",")} %
            </span>
          )}
          {hasDelta && vs && <span className="text-slate-400">{vs}</span>}
          {sub && <span className="min-w-0">{sub}</span>}
        </div>
        {progress && (
          <div className={`mt-2 ${trend ? "" : "pb-4"}`}>
            <div className="h-1.5 bg-slate-100"><div className="h-full" style={{ width: `${Math.min(100, Math.max(0, progress.value || 0))}%`, background: color }} /></div>
            {progress.label && <p className="mt-1 text-[11px] text-slate-400">{progress.label}</p>}
          </div>
        )}
      </div>
      {trend && <div className="mt-auto pt-1"><Sparkline data={trend} color={color} format={trendFormat} /></div>}
    </div>
  );
}

export function pctDelta(cur, prev) {
  if (!prev) return null;
  return ((cur - prev) / prev) * 100;
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-print mb-4 flex flex-wrap gap-x-1 border-b border-ink-100">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold transition ${value === t.value ? "border-brand-500 text-ink-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          {t.label}
          {t.count !== undefined && <span className={`ml-1.5 px-1.5 py-0.5 text-xs ${value === t.value ? "bg-brand-500 text-white" : "bg-slate-100"}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <span className={`relative h-5 w-9 rounded-full transition ${checked ? "bg-brand-500" : "bg-slate-300"}`}>
        <input type="checkbox" className="sr-only" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${checked ? "left-4.5" : "left-0.5"}`} />
      </span>
      {label}
    </label>
  );
}
