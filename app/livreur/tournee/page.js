"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowUp, ArrowDown, Navigation, Phone, MapPin, Route, CheckCircle2, Wallet, Package } from "lucide-react";
import { useFetch } from "@/lib/client";
import { money } from "@/lib/format";
import { PageHeader, Loading, Empty, StatusBadge } from "@/components/ui";
import OrderDetail from "@/components/OrderDetail";

const KEY = "lp_tournee_order";

// Tournée du jour : ordre de passage modifiable, itinéraire Google Maps multi-arrêts, chargement du camion
export default function Page() {
  const { data, loading, reload } = useFetch("/api/orders?status=actives&limit=300");
  const [order, setOrder] = useState([]);
  const [open, setOpen] = useState(null);
  const todo = useMemo(() => (data?.items || []).filter((o) => ["confirmee", "en_preparation", "en_livraison"].includes(o.status)), [data]);

  useEffect(() => {
    if (!data) return;
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
    const ids = todo.map((o) => o._id);
    const kept = saved.filter((id) => ids.includes(id));
    // nouvelles livraisons : regroupées par ville puis par date prévue
    const rest = todo.filter((o) => !kept.includes(o._id))
      .sort((a, b) => (a.city || "").localeCompare(b.city || "") || new Date(a.deliveryDate || a.createdAt) - new Date(b.deliveryDate || b.createdAt))
      .map((o) => o._id);
    setOrder([...kept, ...rest]);
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (ids) => { setOrder(ids); localStorage.setItem(KEY, JSON.stringify(ids)); };
  const move = (i, d) => { const ids = [...order]; const j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; save(ids); };
  const stops = order.map((id) => todo.find((o) => o._id === id)).filter(Boolean);
  const addr = (o) => `${o.address || ""}, ${o.city || ""}, Tunisie`;
  const mapsUrl = stops.length
    ? `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(addr(stops[stops.length - 1]))}${stops.length > 1 ? `&waypoints=${encodeURIComponent(stops.slice(0, -1).slice(0, 9).map(addr).join("|"))}` : ""}`
    : null;
  const load = {};
  for (const o of stops) for (const i of o.items) load[i.name] = (load[i.name] || 0) + i.qty;
  const toCollect = stops.reduce((s, o) => s + o.total - (o.amountPaid || 0), 0);
  const cities = [...new Set(stops.map((o) => o.city))];

  return (
    <div>
      <PageHeader title="Ma tournée" subtitle="Organisez l'ordre de passage puis lancez l'itinéraire complet dans Google Maps">
        {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-primary"><Navigation size={16} /> Lancer l&apos;itinéraire ({stops.length} arrêts)</a>}
      </PageHeader>
      {loading && !data ? <Loading /> : stops.length === 0 ? <div className="card"><Empty label="Aucune livraison à effectuer" /></div> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <ol className="space-y-3">
            {stops.map((o, i) => {
              const rest = o.total - (o.amountPaid || 0);
              return (
                <li key={o._id} className={`card flex gap-4 p-4 ${o.status === "en_livraison" ? "border-purple-300" : ""}`}>
                  <div className="flex flex-col items-center gap-1">
                    <button className="p-1 text-slate-400 hover:text-ink-900 disabled:opacity-20" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter"><ArrowUp size={16} /></button>
                    <span className="flex h-9 w-9 items-center justify-center bg-ink-900 font-display text-lg font-bold text-white">{i + 1}</span>
                    <button className="p-1 text-slate-400 hover:text-ink-900 disabled:opacity-20" disabled={i === stops.length - 1} onClick={() => move(i, 1)} aria-label="Descendre"><ArrowDown size={16} /></button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-bold text-brand-700">{o.number}</span><StatusBadge status={o.status} /></div>
                    <p className="mt-1 text-lg font-bold text-ink-900">{o.customerName}</p>
                    <p className="flex items-start gap-1 text-sm text-slate-600"><MapPin size={14} className="mt-0.5 shrink-0" />{o.address}, <b>{o.city}</b></p>
                    <p className="mt-1 text-xs text-slate-500">{o.items.map((x) => `${x.qty}× ${x.name}`).join(" · ")}</p>
                    {o.notes && <p className="mt-1 bg-amber-50 p-1.5 text-xs">{o.notes}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                    <p className={`font-display text-xl font-bold ${rest > 0 ? "text-brand-600" : "text-green-600"}`}>{rest > 0 ? money(rest) : "Payé"}</p>
                    <div className="flex gap-1">
                      <a href={`tel:${o.customerPhone}`} className="btn-ghost btn-sm"><Phone size={14} /></a>
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr(o))}`} target="_blank" rel="noreferrer" className="btn-ghost btn-sm"><Navigation size={14} /></a>
                      <button className="btn-dark btn-sm" onClick={() => setOpen(o._id)}>Gérer</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="card p-5">
              <p className="label">Résumé de la tournée</p>
              <ul className="mt-2 space-y-2 text-sm">
                <li className="flex items-center gap-2"><Route size={16} className="text-brand-500" /> {stops.length} arrêt(s) · {cities.length} ville(s)</li>
                <li className="flex items-center gap-2"><Wallet size={16} className="text-brand-500" /> {money(toCollect)} à encaisser</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-500" /> {cities.join(", ")}</li>
              </ul>
              {stops.length > 10 && <p className="mt-3 text-xs text-amber-700">Google Maps accepte 10 arrêts par itinéraire : les suivants sont à lancer après.</p>}
            </div>
            <div className="card p-5">
              <p className="label flex items-center gap-2"><Package size={14} /> Chargement du camion</p>
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {Object.entries(load).sort((a, b) => b[1] - a[1]).map(([n, q]) => <li key={n} className="flex justify-between py-1.5"><span>{n}</span><b>{q}</b></li>)}
              </ul>
            </div>
          </aside>
        </div>
      )}
      <OrderDetail id={open} role="livreur" onClose={() => setOpen(null)} onChange={reload} />
    </div>
  );
}
