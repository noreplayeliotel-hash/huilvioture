"use client";
import { CheckCircle2, XCircle, Wallet, Timer, MapPin } from "lucide-react";
import { useFetch } from "@/lib/client";
import { money } from "@/lib/format";
import { PageHeader, Loading, StatCard } from "@/components/ui";
import { pick } from "@/lib/trend";
import { VBarChart, HBarChart } from "@/components/Charts";

const short = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export default function Page() {
  const { data } = useFetch("/api/stats/livreur");
  if (!data) return <Loading />;
  const s = data.summary;
  // taux de réussite jour par jour (un jour sans livraison garde le taux de la veille)
  let last = 100;
  const rateTrend = data.days.map((d) => ({ date: d.date, v: (last = d.delivered + d.failed ? (d.delivered / (d.delivered + d.failed)) * 100 : last) }));
  return (
    <div className="space-y-6">
      <PageHeader title="Mes performances" subtitle="30 derniers jours : livraisons réussies, échecs, encaissements" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Livrées (30 j)" value={s.delivered} icon={CheckCircle2} tone="green" sub={`${s.month} ce mois-ci`} trend={pick(data.days, "delivered")} />
        <StatCard label="Taux de réussite" value={s.successRate == null ? "—" : `${s.successRate.toFixed(0)} %`} icon={XCircle} tone={s.successRate >= 90 ? "green" : "amber"} sub={`${s.failed} échec(s)`} progress={{ value: s.successRate || 0 }} trend={rateTrend} trendFormat={(v) => `${v.toFixed(0)} %`} />
        <StatCard label="Encaissé (30 j)" value={money(s.collected)} icon={Wallet} tone="brand" trend={pick(data.days, "collected")} trendFormat={money} />
        <StatCard label="Délai médian" value={s.medianHours == null ? "—" : s.medianHours < 48 ? `${Math.round(s.medianHours)} h` : `${(s.medianHours / 24).toFixed(1)} j`} icon={Timer} tone="blue" sub="de la commande à la livraison" />
      </div>
      <div className="card p-5">
        <p className="label mb-2">Livraisons par jour</p>
        <VBarChart data={data.days} xKey="date" xFormatter={short} bars={[{ key: "delivered", name: "Livrées", color: "#16a34a" }, { key: "failed", name: "Échecs", color: "#f97316" }]} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <p className="label mb-2">Encaissements par jour</p>
          <VBarChart data={data.days} xKey="date" xFormatter={short} bars={[{ key: "collected", name: "Encaissé (DT)", color: "#e4581c" }]} />
        </div>
        <div className="card p-5">
          <p className="label mb-2 flex items-center gap-1"><MapPin size={12} /> Villes desservies</p>
          {data.cities.length ? <HBarChart data={data.cities} dataKey="n" isMoney={false} color="#2a2a28" /> : <p className="py-10 text-center text-sm text-slate-400">Pas encore de livraison</p>}
        </div>
      </div>
    </div>
  );
}
