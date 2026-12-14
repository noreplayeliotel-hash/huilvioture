"use client";
import { useState } from "react";
import { Truck, MapPin, Phone, AlertTriangle } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { money, dateFr } from "@/lib/format";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, StatusBadge, PayBadge } from "@/components/ui";
import OrderDetail from "@/components/OrderDetail";

export default function Page() {
  const { toast } = useToast();
  const { data, loading, reload } = useFetch("/api/orders?status=ouvertes&limit=2000");
  const { data: fData, reload: reloadF } = useFetch("/api/orders?status=echec&limit=500");
  const { data: lData } = useFetch("/api/users?role=livreur");
  const [open, setOpen] = useState(null);
  const [city, setCity] = useState("");
  const livreurs = (lData?.items || []).filter((l) => l.active);
  const orders = [...(data?.items || []), ...(fData?.items || [])].filter((o) => !city || o.city === city);
  const cities = [...new Set([...(data?.items || []), ...(fData?.items || [])].map((o) => o.city).filter(Boolean))].sort();
  const unassigned = orders.filter((o) => !o.livreur);

  const assign = async (id, livreur) => {
    try {
      await api(`/api/orders/${id}`, { method: "PATCH", body: { livreur } });
      toast("Livreur assigné");
      reload(); reloadF();
    } catch (e) { toast(e.message, "error"); }
  };

  const Card = ({ o }) => (
    <div className="cursor-pointer rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm hover:border-brand-300" onClick={() => setOpen(o._id)}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold text-brand-700">{o.number}</span>
        <StatusBadge status={o.status} />
      </div>
      <p className="mt-1 font-semibold">{o.customerName}</p>
      <p className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> {o.city} — {o.address}</p>
      <p className="flex items-center gap-1 text-xs text-slate-500"><Phone size={12} /> {o.customerPhone}</p>
      <div className="mt-2 flex items-center justify-between">
        <b className="tabular-nums">{money(o.total)}</b>
        <PayBadge status={o.paymentStatus} />
      </div>
      {o.deliveryDate && <p className="mt-1 text-xs text-purple-700">Prévue le {dateFr(o.deliveryDate)}</p>}
      <select className="input mt-2 py-1 text-xs" value={o.livreur?._id || ""} onClick={(e) => e.stopPropagation()} onChange={(e) => assign(o._id, e.target.value)}>
        <option value="">— Assigner un livreur —</option>
        {livreurs.map((l) => <option key={l._id} value={l._id}>{l.name}{l.zone ? ` (${l.zone})` : ""}</option>)}
      </select>
    </div>
  );

  const refresh = () => { reload(); reloadF(); };

  return (
    <div>
      <PageHeader title="Planning des livraisons" subtitle="Assignez les commandes aux livreurs et suivez les tournées en temps réel">
        <select className="input w-auto" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">Toutes les villes</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button className="btn-ghost" onClick={refresh}>Actualiser</button>
      </PageHeader>
      {loading && !data ? <Loading /> : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          <div className="w-72 shrink-0">
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 font-bold text-amber-800"><AlertTriangle size={16} /> Non assignées ({unassigned.length})</div>
            <div className="space-y-2">{unassigned.map((o) => <Card key={o._id} o={o} />)}</div>
          </div>
          {livreurs.map((l) => {
            const mine = orders.filter((o) => o.livreur?._id === l._id);
            const total = mine.reduce((s, o) => s + o.total - (o.amountPaid || 0), 0);
            return (
              <div key={l._id} className="w-72 shrink-0">
                <div className="mb-2 rounded-lg bg-purple-100 px-3 py-2 text-purple-900">
                  <p className="flex items-center gap-2 font-bold"><Truck size={16} /> {l.name} ({mine.length})</p>
                  <p className="text-xs">{l.zone || "—"} · à encaisser : {money(total)}</p>
                </div>
                <div className="space-y-2">{mine.map((o) => <Card key={o._id} o={o} />)}</div>
              </div>
            );
          })}
        </div>
      )}
      <OrderDetail id={open} role="admin" onClose={() => setOpen(null)} onChange={refresh} />
    </div>
  );
}
