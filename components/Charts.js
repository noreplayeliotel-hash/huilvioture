"use client";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell, ComposedChart, Line,
} from "recharts";
import { money, num } from "@/lib/format";

export const PALETTE = ["#f97c07", "#2563eb", "#16a34a", "#9333ea", "#dc2626", "#0891b2", "#ca8a04", "#db2777", "#475569", "#65a30d"];

const shortDate = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");
const kfmt = (v) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : num(v));

const TooltipBox = ({ active, payload, label, labelFormatter, isMoney = true }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-slate-700">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name} : <b>{p.dataKey === "orders" || p.dataKey === "delivered" || p.dataKey === "qty" ? num(p.value) : isMoney ? money(p.value) : num(p.value)}</b>
        </p>
      ))}
    </div>
  );
};

export function SalesAreaChart({ data, height = 280 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f97c07" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#f97c07" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
        <XAxis dataKey="date" tickFormatter={shortDate} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis yAxisId="l" tickFormatter={kfmt} fontSize={11} tickLine={false} axisLine={false} width={45} />
        <YAxis yAxisId="r" orientation="right" fontSize={11} tickLine={false} axisLine={false} width={30} />
        <Tooltip content={<TooltipBox labelFormatter={(d) => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area yAxisId="l" type="monotone" dataKey="revenue" name="Chiffre d'affaires" stroke="#f97c07" strokeWidth={2} fill="url(#rev)" />
        <Line yAxisId="l" type="monotone" dataKey="collected" name="Encaissé" stroke="#16a34a" strokeWidth={2} dot={false} />
        <Bar yAxisId="r" dataKey="orders" name="Commandes" fill="#2563eb" opacity={0.35} barSize={10} radius={[3, 3, 0, 0]} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function HBarChart({ data, dataKey = "revenue", nameKey = "name", height, color = "#f97c07", isMoney = true }) {
  const h = height || Math.max(160, data.length * 34);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
        <XAxis type="number" tickFormatter={kfmt} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey={nameKey} width={140} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => (String(v).length > 20 ? String(v).slice(0, 19) + "…" : v)} />
        <Tooltip content={<TooltipBox isMoney={isMoney} />} />
        <Bar dataKey={dataKey} name={isMoney ? "Montant" : "Quantité"} fill={color} radius={[0, 4, 4, 0]} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VBarChart({ data, bars, xKey, height = 240, xFormatter }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
        <XAxis dataKey={xKey} fontSize={11} tickLine={false} axisLine={false} tickFormatter={xFormatter} />
        <YAxis tickFormatter={kfmt} fontSize={11} tickLine={false} axisLine={false} width={45} />
        <Tooltip content={<TooltipBox labelFormatter={xFormatter} />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {bars.map((b, i) => (
          <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color || PALETTE[i]} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, dataKey = "revenue", nameKey = "name", height = 240, isMoney = true }) {
  const filtered = data.filter((d) => d[dataKey] > 0);
  if (!filtered.length) return <p className="py-10 text-center text-sm text-slate-400">Aucune donnée</p>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={filtered} dataKey={dataKey} nameKey={nameKey} innerRadius="55%" outerRadius="85%" paddingAngle={2}>
          {filtered.map((d, i) => (
            <Cell key={i} fill={d.color || PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => (isMoney ? money(v) : num(v))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
