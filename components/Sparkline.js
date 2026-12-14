"use client";
import { useId } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceDot } from "recharts";

const sd = (d) => (d && d.length >= 10 ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : d && d.length === 7 ? `${d.slice(5, 7)}/${d.slice(0, 4)}` : d ?? "");

/* Mini-courbe : data = [{ date, v }] ou [nombres]. format(v) pour l'infobulle. */
export default function Sparkline({ data, color = "#e4581c", height = 46, format = (v) => v, highlightLast = true }) {
  const id = useId().replace(/:/g, "");
  const pts = (data || []).map((d, i) => (typeof d === "number" ? { date: String(i), v: d } : d));
  if (pts.length < 2) return null;
  const last = pts[pts.length - 1];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={pts} margin={{ top: 4, right: 3, left: 3, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={[0, "auto"]} />
        <XAxis dataKey="date" hide />
        <Tooltip cursor={{ stroke: "#cbd5e1" }} content={({ active, payload }) => (active && payload?.[0] ? (
          <div className="border border-slate-200 bg-white px-2 py-1 text-[11px] shadow">{sd(payload[0].payload.date)} · <b>{format(payload[0].value)}</b></div>
        ) : null)} />
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} fill={`url(#${id})`} isAnimationActive={false} />
        {highlightLast && <ReferenceDot x={last.date} y={last.v} r={2.5} fill={color} stroke="#fff" strokeWidth={1} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}
