"use client";
import { useState } from "react";
import { Trophy, Target, Medal, FileText, MapPin } from "lucide-react";
import { useFetch } from "@/lib/client";
import { money } from "@/lib/format";
import { PageHeader, Loading, StatCard } from "@/components/ui";

const MEDAL = ["text-amber-500", "text-slate-400", "text-orange-700"];

export default function Leaderboard({ role }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const { data } = useFetch(`/api/stats/leaderboard?month=${month}`);
  const rows = data?.rows || [];
  const me = rows.find((r) => r.me);
  const pace = data ? data.elapsed / data.daysIn : 1;
  return (
    <div className="space-y-6">
      <PageHeader title={role === "admin" ? "Classement des commerciaux" : "Objectifs & classement"} subtitle="Chiffre d'affaires du mois, progression vers l'objectif, devis gagnés et visites">
        <input type="month" className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
      </PageHeader>
      {!data ? <Loading /> : <>
        {me && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Mon rang" value={`${me.rank} / ${rows.length}`} icon={Trophy} tone="amber" sub={me.rank === 1 ? "en tête du classement" : `${money(Math.max(0, (rows[me.rank - 2]?.revenue || 0) - me.revenue))} derrière le ${me.rank - 1}e`} />
            <StatCard label="Mon CA du mois" value={money(me.revenue)} icon={Medal} sub={`${me.orders} commande(s) · ${me.customers} client(s)`} progress={{ value: rows[0]?.revenue ? (me.revenue / rows[0].revenue) * 100 : 0, label: "par rapport au premier" }} />
            <StatCard label="Objectif" value={me.target ? `${me.progress.toFixed(0)} %` : "—"} icon={Target} tone={me.progress >= pace * 100 ? "green" : "red"} progress={me.target ? { value: me.progress } : undefined} sub={me.target ? `reste ${money(Math.max(0, me.target - me.revenue))} · rythme attendu ${(pace * 100).toFixed(0)} %` : "pas d'objectif fixé"} />
            <StatCard label="Ma commission" value={money(me.commission)} icon={FileText} tone="green" sub={`${me.quotesWon}/${me.quotes} devis gagnés · ${me.visits} visites`} />
          </div>
        )}
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>#</th><th>Commercial</th><th className="text-right">CA</th><th>Objectif</th><th className="text-right">Cmd</th><th className="text-right">Clients</th><th className="text-right">Devis gagnés</th><th className="text-right">Visites</th>{role === "admin" && <><th className="text-right">Marge</th><th className="text-right">Commission</th></>}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={r.me ? "bg-brand-50" : ""}>
                  <td className="font-display text-xl font-bold">{r.rank <= 3 ? <Trophy size={18} className={MEDAL[r.rank - 1]} /> : r.rank}</td>
                  <td><p className="font-semibold">{r.name}{r.me && " (moi)"}</p><p className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={11} />{r.zone || "—"}</p></td>
                  <td className="text-right font-bold tabular-nums">{money(r.revenue)}</td>
                  <td className="min-w-44">
                    {r.target ? <>
                      <div className="relative h-2 bg-slate-100">
                        <span className={`absolute inset-y-0 left-0 ${r.progress >= pace * 100 ? "bg-green-500" : "bg-brand-500"}`} style={{ width: `${Math.min(100, r.progress)}%` }} />
                        <span className="absolute -top-1 h-4 w-0.5 bg-ink-900" style={{ left: `${Math.min(100, pace * 100)}%` }} title="Rythme attendu à date" />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{r.progress.toFixed(0)} % de {money(r.target)}</p>
                    </> : <span className="text-xs text-slate-400">—</span>}
                  </td>
                  <td className="text-right">{r.orders}</td>
                  <td className="text-right">{r.customers}</td>
                  <td className="text-right">{r.quotesWon}/{r.quotes}</td>
                  <td className="text-right">{r.visits}</td>
                  {role === "admin" && <><td className="text-right tabular-nums">{money(r.margin)}</td><td className="text-right tabular-nums">{money(r.commission)}</td></>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">Le trait noir sur la barre indique où il faudrait en être à cette date du mois pour atteindre l&apos;objectif.</p>
      </>}
    </div>
  );
}
