"use client";
import { useState } from "react";
import { Play, CheckCheck, Printer, Undo2, MapPin, CalendarDays, Truck, PackageOpen } from "lucide-react";
import { api, useFetch, qs } from "@/lib/client";
import { dateFr } from "@/lib/format";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, Tabs, StatusBadge } from "@/components/ui";

/* File de préparation : commandes confirmées → en préparation → prêtes pour le livreur */
export default function PreparationPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState("todo");
  const { data, reload } = useFetch("/api/orders" + qs({ status: "a_preparer", limit: 300 }));
  const { data: prods } = useFetch("/api/products");
  const pmap = Object.fromEntries((prods?.items || []).map((p) => [p._id, p]));
  const all = (data?.items || []).slice().sort((a, b) => new Date(a.deliveryDate || a.createdAt) - new Date(b.deliveryDate || b.createdAt));
  const todo = all.filter((o) => !o.preparedAt && o.status === "confirmee");
  const doing = all.filter((o) => !o.preparedAt && o.status === "en_preparation");
  const ready = all.filter((o) => o.preparedAt);
  const list = tab === "todo" ? todo : tab === "doing" ? doing : ready;

  const act = async (o, prepare) => {
    try {
      await api(`/api/orders/${o._id}`, { method: "PATCH", body: { prepare } });
      toast(prepare === "start" ? `${o.number} : préparation commencée` : prepare === "done" ? `${o.number} prête pour la livraison` : "Préparation annulée");
      reload();
    } catch (e) { toast(e.message, "error"); }
  };

  return (
    <div>
      <PageHeader title="Préparation des commandes" subtitle="Prélevez les produits, contrôlez, puis marquez la commande prête pour le livreur" />
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: "todo", label: `À préparer (${todo.length})` },
        { value: "doing", label: `En cours (${doing.length})` },
        { value: "ready", label: `Prêtes (${ready.length})` },
      ]} />
      {!data ? <Loading /> : !list.length ? (
        <div className="card flex flex-col items-center py-16 text-slate-500"><PackageOpen size={36} className="mb-2 text-slate-300" />Rien dans cette file</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((o) => {
            const items = o.items.map((i) => ({ ...i, p: pmap[i.product] })).sort((a, b) => String(a.p?.location || "zz").localeCompare(String(b.p?.location || "zz")));
            const late = o.deliveryDate && new Date(o.deliveryDate) < new Date(new Date().toDateString());
            return (
              <div key={o._id} className={`card ${late ? "border-l-4 border-l-red-500" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 p-4">
                  <div>
                    <p className="font-mono text-sm font-bold">{o.number}</p>
                    <p className="font-semibold text-ink-900">{o.customerName}</p>
                    <p className="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><MapPin size={12} /> {o.city}</span>
                      <span className={`flex items-center gap-1 ${late ? "font-bold text-red-600" : ""}`}><CalendarDays size={12} /> {o.deliveryDate ? `Livraison ${dateFr(o.deliveryDate)}` : `Commandée ${dateFr(o.createdAt)}`}</span>
                      {o.livreur && <span className="flex items-center gap-1"><Truck size={12} /> {o.livreur.name}</span>}
                    </p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <table className="table">
                  <thead><tr><th>Empl.</th><th>Produit</th><th className="text-right">Qté</th><th className="text-right">Stock</th></tr></thead>
                  <tbody>{items.map((i) => (
                    <tr key={i.product}>
                      <td className="font-mono text-xs font-bold">{i.p?.location || "—"}</td>
                      <td>{i.name}</td>
                      <td className="text-right text-base font-bold">{i.qty}</td>
                      <td className={`text-right text-xs ${i.p && i.p.stock < 0 ? "text-red-600" : "text-slate-400"}`}>{i.p?.stock ?? ""}</td>
                    </tr>
                  ))}</tbody>
                </table>
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-3">
                  {o.preparedAt && <span className="mr-auto text-xs text-green-700">✓ Préparée par <b>{o.preparedByName}</b> le {dateFr(o.preparedAt, true)}</span>}
                  <a className="btn-ghost btn-sm" href={`/impression/preparation/${o._id}`} target="_blank"><Printer size={14} /> Bon de préparation</a>
                  {o.status === "confirmee" && !o.preparedAt && <button className="btn-ghost btn-sm" onClick={() => act(o, "start")}><Play size={14} /> Commencer</button>}
                  {!o.preparedAt && <button className="btn-primary btn-sm" onClick={() => act(o, "done")}><CheckCheck size={14} /> Prête</button>}
                  {o.preparedAt && <button className="btn-ghost btn-sm" onClick={() => act(o, "undo")}><Undo2 size={14} /> Rouvrir</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
