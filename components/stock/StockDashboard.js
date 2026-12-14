"use client";
import Link from "next/link";
import { Warehouse, AlertTriangle, PackageX, PackageOpen, PackageCheck, ArrowDownLeft, ArrowUpRight, ClipboardCheck, ArrowRight, Boxes } from "lucide-react";
import { useFetch } from "@/lib/client";
import { pick } from "@/lib/trend";
import { money, num, dateFr } from "@/lib/format";
import { STOCK_TYPES, ROLES } from "@/lib/constants";
import { PageHeader, Loading, StatCard } from "@/components/ui";

export default function StockDashboard({ user, base }) {
  const { data } = useFetch("/api/stock/overview");
  if (!data) return <Loading />;
  const k = data.kpi;
  return (
    <div>
      <PageHeader title={`Bonjour ${user?.name?.split(" ")[0] || ""}`} subtitle={`Entrepôt · ${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`}>
        <Link href={`${base}/receptions?new=1`} className="btn-primary"><PackageCheck size={16} /> Réception</Link>
        <Link href={`${base}/preparation`} className="btn-dark"><PackageOpen size={16} /> Préparer ({k.toPrepare})</Link>
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Commandes à préparer" value={k.toPrepare} sub={`${k.ready} prête(s) pour le livreur`} icon={PackageOpen} tone="brand" progress={{ value: k.toPrepare + k.ready ? (k.ready / (k.toPrepare + k.ready)) * 100 : 0, label: "part déjà prête" }} />
        <StatCard label="Sous le seuil / ruptures" value={`${k.low} / ${k.out}`} icon={AlertTriangle} tone="red" sub="produits à réapprovisionner" />
        <StatCard label="Entrées / sorties du jour" value={`+${k.inToday} / -${k.outToday}`} icon={ArrowDownLeft} tone="blue" sub="sorties sur 30 jours" trend={pick(data.days, "out")} trendFormat={(v) => `${num(v)} unités`} />
        <StatCard label="Valeur du stock" value={money(k.value)} sub={`${num(k.units)} unités`} icon={Warehouse} tone="green" trend={pick(data.days, "in")} trendFormat={(v) => `+${num(v)} entrées`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <p className="font-bold text-ink-900">À réapprovisionner</p>
            <Link href={`${base}/stock`} className="flex items-center gap-1 text-sm text-brand-600">État du stock <ArrowRight size={14} /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Produit</th><th className="text-right">Stock</th><th className="text-right">Seuil</th><th className="text-right">Ventes / jour</th><th className="text-right">Couverture</th><th className="text-right">À commander</th></tr></thead>
              <tbody>
                {data.alerts.slice(0, 12).map((p) => (
                  <tr key={p._id}>
                    <td><p className="font-medium">{p.name}</p><p className="font-mono text-[11px] text-slate-400">{p.location || p.sku}</p></td>
                    <td className={`text-right font-bold ${p.stock <= 0 ? "text-red-600" : "text-amber-600"}`}>{p.stock}</td>
                    <td className="text-right text-slate-500">{p.minStock}</td>
                    <td className="text-right text-xs">{p.perDay ? p.perDay.toFixed(1) : "—"}</td>
                    <td className="text-right text-xs">{p.daysLeft === null ? "—" : `${p.daysLeft} j`}</td>
                    <td className="text-right font-semibold">{p.suggested}</td>
                  </tr>
                ))}
                {!data.alerts.length && <tr><td colSpan={6} className="py-8 text-center text-green-700">✓ Aucun produit sous le seuil d&apos;alerte</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <p className="font-bold text-ink-900">File de préparation</p>
              <Link href={`${base}/preparation`} className="text-sm text-brand-600">Tout voir</Link>
            </div>
            <ul className="divide-y divide-slate-100">
              {data.toPrepare.slice(0, 6).map((o) => (
                <li key={o._id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <div><p className="font-mono text-xs font-bold">{o.number}</p><p className="text-xs text-slate-500">{o.customerName} · {o.city}</p></div>
                  <span className={`badge ${o.preparedAt ? "bg-green-100 text-green-800" : o.status === "en_preparation" ? "bg-indigo-100 text-indigo-800" : "bg-blue-100 text-blue-800"}`}>{o.preparedAt ? "Prête" : o.status === "en_preparation" ? "En cours" : "À préparer"}</span>
                </li>
              ))}
              {!data.toPrepare.length && <li className="p-6 text-center text-sm text-slate-500">Aucune commande en attente</li>}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <StatCard label="Achats du mois" value={money(k.purchasesMonth)} icon={Boxes} tone="slate" />
            <StatCard label="Inventaires ouverts" value={k.openInventories} icon={ClipboardCheck} tone="amber" />
          </div>
        </div>
      </div>

      <div className="card mt-6">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <p className="font-bold text-ink-900">Derniers mouvements</p>
          <Link href={`${base}/mouvements`} className="text-sm text-brand-600">Traçabilité complète</Link>
        </div>
        <ul className="divide-y divide-slate-100">
          {data.lastMoves.map((m) => (
            <li key={m._id} className="flex items-center gap-3 px-4 py-2 text-sm">
              {m.qty > 0 ? <ArrowDownLeft size={16} className="text-green-600" /> : <ArrowUpRight size={16} className="text-red-500" />}
              <span className="flex-1">{m.productName} <span className="text-xs text-slate-400">· {STOCK_TYPES[m.type]}</span></span>
              <b className={m.qty > 0 ? "text-green-700" : "text-red-600"}>{m.qty > 0 ? "+" : ""}{m.qty}</b>
              <span className="w-40 text-right text-xs text-slate-500">{m.userName || "Site web"}{m.userRole ? ` (${ROLES[m.userRole]?.split(" ")[0]})` : ""}<br />{dateFr(m.createdAt, true)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
