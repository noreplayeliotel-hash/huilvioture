"use client";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceDot, Line, ComposedChart } from "recharts";
import { ArrowUpRight, ArrowDownRight, Minus, CalendarSearch } from "lucide-react";
import { money, num } from "@/lib/format";

/* Indicateurs du rapport des ventes : bloc principal avec courbe + tuiles avec mini-courbes et évolution */

const sd = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");
const kfmt = (v) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : num(v));
const longDate = (d) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

const METRICS = {
  revenue: (d) => d.revenue,
  orders: (d) => d.orders,
  basket: (d) => (d.orders ? d.revenue / d.orders : 0),
  margin: (d) => d.margin,
  collected: (d) => d.collected,
  delivered: (d) => d.delivered,
  liters: (d) => d.liters || 0,
  unpaid: (d) => Math.max(0, d.unpaid || 0),
  expenses: (d) => d.expenses,
  net: (d) => d.margin - d.expenses,
};

function delta(cur, prev) {
  if (prev == null) return null;
  if (!prev) return cur ? { pct: null, up: cur > 0 } : null;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  return { pct, up: pct >= 0 };
}

function Delta({ d, inverse = false, vs }) {
  if (!d) return null;
  const flat = d.pct !== null && Math.abs(d.pct) < 0.5;
  const good = flat ? null : inverse ? !d.up : d.up;
  const Icon = flat ? Minus : d.up ? ArrowUpRight : ArrowDownRight;
  const cls = good === null ? "bg-slate-100 text-slate-600" : good ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700";
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 font-semibold tabular-nums ${cls}`}>
        <Icon size={13} strokeWidth={2.5} />
        {d.pct === null ? "nouveau" : `${Math.abs(d.pct).toFixed(1).replace(".", ",")} %`}
      </span>
      {vs && <span className="text-slate-400">{vs}</span>}
    </span>
  );
}

function Spark({ data, k, color, highlight }) {
  const pts = data.map((d) => ({ date: d.date, v: METRICS[k](d) }));
  const id = `sp-${k}`;
  const hi = highlight && pts.find((p) => p.date === highlight);
  return (
    <ResponsiveContainer width="100%" height={46}>
      <AreaChart data={pts} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={[0, "auto"]} />
        <XAxis dataKey="date" hide />
        <Tooltip cursor={{ stroke: "#cbd5e1" }} content={({ active, payload }) => active && payload?.[0] ? (
          <div className="border border-slate-200 bg-white px-2 py-1 text-[11px] shadow">{sd(payload[0].payload.date)} · <b>{k === "orders" || k === "delivered" ? num(payload[0].value) : k === "liters" ? `${num(payload[0].value, 1)} L` : money(payload[0].value)}</b></div>
        ) : null} />
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} fill={`url(#${id})`} isAnimationActive={false} />
        {hi && <ReferenceDot x={hi.date} y={hi.v} r={3} fill={color} stroke="#fff" strokeWidth={1.5} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function Tile({ label, value, sub, d, inverse, vs, trend, k, color, highlight, bar, wide }) {
  return (
    <div className={`flex flex-col border border-ink-100 bg-white ${wide ? "col-span-2" : ""}`}>
      <div className="px-4 pt-4">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <p className="mt-1 font-display text-[26px] font-bold leading-none tracking-tight text-ink-900 tabular-nums">{value}</p>
        <div className="mt-2 flex min-h-[22px] flex-wrap items-center gap-x-2 gap-y-1">
          <Delta d={d} inverse={inverse} vs={vs} />
          {sub && <span className="text-xs text-slate-500">{sub}</span>}
        </div>
        {bar && (
          <div className="mt-2">
            <div className="h-1.5 bg-slate-100"><div className="h-full" style={{ width: `${Math.min(100, Math.max(0, bar.value))}%`, background: color }} /></div>
            <p className="mt-1 text-[11px] text-slate-400">{bar.label}</p>
          </div>
        )}
      </div>
      <div className="mt-auto pt-1">{trend?.length > 1 && <Spark data={trend} k={k} color={color} highlight={highlight} />}</div>
    </div>
  );
}

export default function KpiBoard({ s, prev, trend, prevSeries, single, day, isAdmin, role, commission, onPickDay }) {
  const p = prev || null;
  const vs = single ? "vs veille" : "vs période préc.";
  const basket = s.avgBasket;
  const net = s.netProfit;
  const collectRate = s.revenue ? (s.collected / s.revenue) * 100 : 0;
  const lastSale = single && !s.orders ? [...(trend || [])].reverse().find((d) => d.orders > 0 && d.date < day) : null;

  // Courbe principale : CA de la période (ou des 30 derniers jours) + période précédente en pointillés
  const chart = (trend || []).map((d, i) => ({ date: d.date, revenue: d.revenue, orders: d.orders, prev: !single && prevSeries?.[i] ? prevSeries[i].revenue : undefined }));
  const hi = single && chart.find((c) => c.date === day);
  const best = chart.reduce((m, c) => (c.revenue > (m?.revenue || 0) ? c : m), null);

  return (
    <div className="space-y-4">
      <div className="grid border border-ink-100 bg-white lg:grid-cols-[minmax(260px,320px)_1fr]">
        <div className="flex flex-col border-b border-ink-100 p-5 lg:border-b-0 lg:border-r">
          <p className="text-[13px] font-medium text-slate-500">Chiffre d&apos;affaires {single ? "du jour" : "de la période"}</p>
          <p className="mt-2 font-display text-[44px] font-bold leading-none tracking-tight text-ink-900 tabular-nums">{money(s.revenue)}</p>
          <div className="mt-3"><Delta d={p && delta(s.revenue, p.revenue)} vs={p ? `${vs} (${money(p.revenue)})` : ""} /></div>
          <dl className="mt-6 grid grid-cols-3 divide-x divide-ink-100 border-y border-ink-100 py-3 text-center">
            {[["Commandes", num(s.orders), p && delta(s.orders, p.orders)], ["Panier moyen", money(basket).replace(" DT", ""), p && delta(basket, p.avgBasket)], ["Clients", num(s.customers), p && delta(s.customers, p.customers)]].map(([l, v, d]) => (
              <div key={l} className="px-1">
                <dt className="text-[11px] text-slate-500">{l}</dt>
                <dd className="mt-0.5 font-display text-xl font-bold text-ink-900 tabular-nums">{v}</dd>
                {d && d.pct !== null && <dd className={`text-[11px] font-semibold tabular-nums ${Math.abs(d.pct) < 0.5 ? "text-slate-400" : d.up ? "text-emerald-600" : "text-red-600"}`}>{d.up ? "+" : "−"}{Math.abs(d.pct).toFixed(0)} %</dd>}
              </div>
            ))}
          </dl>
          {lastSale ? (
            <button onClick={() => onPickDay?.(lastSale.date)} className="mt-4 flex items-center gap-2 bg-brand-50 px-3 py-2 text-left text-xs text-brand-800 hover:bg-brand-100">
              <CalendarSearch size={15} className="shrink-0" /> Aucune vente ce jour. Dernière activité le <b>{longDate(lastSale.date)}</b> ({money(lastSale.revenue)})
            </button>
          ) : best && best.revenue > 0 ? (
            <p className="mt-4 text-xs text-slate-500">Meilleur jour : <b className="text-ink-900">{longDate(best.date)}</b> · {money(best.revenue)}</p>
          ) : null}
        </div>
        <div className="p-4 pb-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm font-semibold text-ink-900">{single ? "30 derniers jours" : "Évolution sur la période"}</p>
            <div className="flex items-center gap-4 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-brand-500" /> Chiffre d&apos;affaires</span>
              {!single && <span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t-2 border-dashed border-slate-400" /> Période précédente</span>}
              {single && <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink-900" /> Jour affiché</span>}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={chart} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} onClick={(e) => single && e?.activeLabel && onPickDay?.(e.activeLabel)}>
              <defs>
                <linearGradient id="kpi-rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e4581c" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#e4581c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#eef0f2" />
              <XAxis dataKey="date" tickFormatter={sd} fontSize={11} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "#94a3b8" }} />
              <YAxis tickFormatter={kfmt} fontSize={11} tickLine={false} axisLine={false} width={42} tick={{ fill: "#94a3b8" }} />
              <Tooltip cursor={{ stroke: "#cbd5e1", strokeDasharray: "3 3" }} content={({ active, payload, label }) => active && payload?.length ? (
                <div className="border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
                  <p className="mb-1 font-semibold capitalize text-ink-900">{longDate(label)}</p>
                  <p>CA : <b>{money(payload[0].payload.revenue)}</b> · {num(payload[0].payload.orders)} cmd</p>
                  {payload[0].payload.prev !== undefined && <p className="text-slate-500">Période préc. : {money(payload[0].payload.prev)}</p>}
                  {single && <p className="mt-1 text-[11px] text-brand-600">Cliquer pour afficher ce jour</p>}
                </div>
              ) : null} />
              {!single && <Line type="monotone" dataKey="prev" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />}
              <Area type="monotone" dataKey="revenue" stroke="#e4581c" strokeWidth={2.25} fill="url(#kpi-rev)" activeDot={{ r: 4, strokeWidth: 0 }} isAnimationActive={false} style={{ cursor: single ? "pointer" : "default" }} />
              {hi && <ReferenceDot x={hi.date} y={hi.revenue} r={5} fill="#1c1c1c" stroke="#fff" strokeWidth={2} />}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {isAdmin && <Tile label="Marge brute" value={money(s.margin)} k="margin" color="#16a34a" trend={trend} highlight={single && day} d={p && delta(s.margin, p.margin)} vs={vs} bar={{ value: s.marginRate, label: `${s.marginRate.toFixed(1).replace(".", ",")} % du chiffre d'affaires` }} />}
        <Tile label="Encaissé" value={money(s.collected)} k="collected" color="#2563eb" trend={trend} highlight={single && day} d={p && delta(s.collected, p.collected)} vs={vs} bar={{ value: collectRate, label: `${collectRate.toFixed(0)} % du CA encaissé` }} />
        <Tile label="Reste à encaisser" value={money(s.unpaid)} k="unpaid" color="#dc2626" inverse trend={trend} highlight={single && day} d={p && delta(s.unpaid, p.unpaid)} vs={vs} sub={s.cancelled ? `${s.cancelled} annulée(s) · ${money(s.cancelledAmount)}` : ""} />
        <Tile label="Commandes livrées" value={num(s.delivered)} k="delivered" color="#475569" trend={trend} highlight={single && day} d={p && delta(s.delivered, p.delivered)} vs={vs} sub={money(s.deliveredRevenue)} />
        <Tile label="Volume vendu" value={`${num(s.liters, 1)} L`} k="liters" color="#0891b2" trend={trend} highlight={single && day} d={p && delta(s.liters, p.liters)} vs={vs} sub={`${num(s.units)} article(s)`} />
        {isAdmin && <Tile label="Dépenses" value={money(s.expenses)} k="expenses" color="#b45309" inverse trend={trend} highlight={single && day} d={p && delta(s.expenses, p.expenses)} vs={vs} />}
        {isAdmin && <Tile label="Résultat net" value={money(net)} k="net" color={net >= 0 ? "#16a34a" : "#dc2626"} trend={trend} highlight={single && day} d={p && delta(net, p.netProfit)} vs={vs} sub="marge − dépenses" wide />}
        {role === "commercial" && commission != null && <Tile label="Ma commission" value={money(commission)} k="margin" color="#16a34a" trend={null} />}
      </div>
    </div>
  );
}
