"use client";
import { useState } from "react";
import { Phone, MapPin, Navigation, Package, CheckCircle2, Truck, Wallet, RefreshCw } from "lucide-react";
import { useFetch } from "@/lib/client";
import { money, dateFr } from "@/lib/format";
import { PageHeader, Loading, Empty, StatusBadge, PayBadge, StatCard, Tabs, pctDelta } from "@/components/ui";
import { dailyTrend, pick } from "@/lib/trend";
import OrderDetail from "@/components/OrderDetail";

export default function Page() {
  const { data, loading, reload } = useFetch("/api/orders?limit=300");
  const { data: dash, reload: reloadDash } = useFetch("/api/stats/dashboard");
  const [tab, setTab] = useState("todo");
  const [open, setOpen] = useState(null);
  const all = data?.items || [];
  const todo = all.filter((o) => ["confirmee", "en_preparation", "en_livraison", "en_attente"].includes(o.status));
  const failed = all.filter((o) => o.status === "echec");
  const todayStr = new Date().toDateString();
  const doneToday = all.filter((o) => o.status === "livree" && o.deliveredAt && new Date(o.deliveredAt).toDateString() === todayStr);
  const list = tab === "todo" ? todo : tab === "echec" ? failed : doneToday;
  const toCollect = todo.reduce((s, o) => s + o.total - (o.amountPaid || 0), 0);
  const refresh = () => { reload(); reloadDash(); };
  const S = dash?.series || [];
  const deliveredTrend = dailyTrend(all.filter((o) => o.status === "livree"), { date: (o) => o.deliveredAt, days: 14 });

  return (
    <div>
      <PageHeader title="Mes livraisons" subtitle={new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}>
        <button className="btn-ghost" onClick={refresh}><RefreshCw size={16} /> Actualiser</button>
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="À livrer" value={todo.length} icon={Truck} tone="purple" sub={`${todo.filter((o) => o.status === "en_livraison").length} en route`} progress={{ value: todo.length + doneToday.length ? (doneToday.length / (todo.length + doneToday.length)) * 100 : 0, label: `${doneToday.length} sur ${todo.length + doneToday.length} faites aujourd’hui` }} />
        <StatCard label="Livrées aujourd'hui" value={doneToday.length} icon={CheckCircle2} tone="green" delta={pctDelta(doneToday.length, deliveredTrend.at(-2)?.v)} vs="vs hier" trend={deliveredTrend} />
        <StatCard label="Encaissé aujourd'hui" value={money(dash?.today?.collected)} icon={Wallet} tone="brand" delta={pctDelta(dash?.today?.collected, dash?.yesterday?.collected)} vs="vs hier" trend={pick(S.slice(-14), "collected")} trendFormat={money} />
        <StatCard label="Reste à encaisser" value={money(toCollect)} icon={Package} tone="red" sub="sur les livraisons en cours" />
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "todo", label: "À livrer", count: todo.length }, { value: "done", label: "Livrées aujourd'hui", count: doneToday.length }, { value: "echec", label: "Échecs", count: failed.length }]} />
      {loading && !data ? <Loading /> : list.length === 0 ? <Empty label="Rien ici pour le moment" /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((o) => {
            const rest = o.total - (o.amountPaid || 0);
            const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address || ""} ${o.city || ""} Tunisie`)}`;
            return (
              <div key={o._id} className={`card p-4 ${o.status === "en_livraison" ? "border-purple-300 ring-2 ring-purple-100" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-brand-700">{o.number}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-2 text-lg font-bold text-ink-900">{o.customerName}</p>
                <p className="flex items-start gap-1 text-sm text-slate-600"><MapPin size={15} className="mt-0.5 shrink-0" /> {o.address}, {o.city}</p>
                <ul className="mt-2 space-y-0.5 rounded-lg bg-slate-50 p-2 text-sm">
                  {o.items.map((i, k) => <li key={k}><b>{i.qty}×</b> {i.name}</li>)}
                </ul>
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">À encaisser</p>
                    <p className={`text-xl font-bold tabular-nums ${rest > 0 ? "text-brand-600" : "text-green-600"}`}>{money(rest)}</p>
                  </div>
                  <PayBadge status={o.paymentStatus} />
                </div>
                {o.deliveryDate && <p className="mt-1 text-xs text-purple-700">Prévue le {dateFr(o.deliveryDate)}</p>}
                {o.notes && <p className="mt-1 rounded bg-amber-50 p-1.5 text-xs">{o.notes}</p>}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <a href={`tel:${o.customerPhone}`} className="btn-ghost px-2"><Phone size={16} /> Appeler</a>
                  <a href={maps} target="_blank" rel="noreferrer" className="btn-ghost px-2"><Navigation size={16} /> GPS</a>
                  <button className="btn-dark px-2" onClick={() => setOpen(o._id)}>Gérer</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <OrderDetail id={open} role="livreur" onClose={() => setOpen(null)} onChange={refresh} />
    </div>
  );
}
