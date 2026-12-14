"use client";
import { useState } from "react";
import { ScrollText, Users, ShieldAlert, Activity, LogIn, Plus, Pencil, Trash2, LogOut } from "lucide-react";
import { useFetch, qs } from "@/lib/client";
import { dailyTrend } from "@/lib/trend";
import { dateFr, downloadCSV } from "@/lib/format";
import { ROLES } from "@/lib/constants";
import { PageHeader, Loading, Empty, StatCard } from "@/components/ui";

const ACTIONS = {
  create: ["Création", Plus, "bg-green-100 text-green-700"],
  update: ["Modification", Pencil, "bg-blue-100 text-blue-700"],
  delete: ["Suppression", Trash2, "bg-red-100 text-red-700"],
  login: ["Connexion", LogIn, "bg-slate-100 text-slate-700"],
  logout: ["Déconnexion", LogOut, "bg-slate-100 text-slate-500"],
  login_failed: ["Échec connexion", ShieldAlert, "bg-amber-100 text-amber-800"],
};
const ROLE_C = { admin: "text-brand-600", commercial: "text-blue-600", livreur: "text-purple-600", magasinier: "text-amber-600", client: "text-slate-500" };

export default function Page() {
  const [f, setF] = useState({ q: "", user: "", action: "", entity: "", from: "", to: "" });
  const { data, loading } = useFetch("/api/activity" + qs(f));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const rows = data?.items || [];
  const sm = data?.summary || {};
  const actTrend = dailyTrend(rows, { days: 14 });
  const peopleTrend = Object.entries(rows.reduce((a, r) => { const k = new Date(r.createdAt).toLocaleDateString("sv-SE"); (a[k] ||= new Set()).add(r.userName); return a; }, {})).map(([date, set]) => ({ date, v: set.size }));
  const failTrend = dailyTrend(rows.filter((r) => r.action === "login_failed"), { days: 14 });
  return (
    <div>
      <PageHeader title="Journal d'activité" subtitle="Toutes les actions enregistrées dans l'application : qui, quoi, quand, depuis où (conservé 1 an)">
        <button className="btn-ghost" onClick={() => downloadCSV("journal.csv", rows, [
          { label: "Date", value: (r) => dateFr(r.createdAt, true) }, { label: "Utilisateur", value: (r) => r.userName }, { label: "Rôle", value: (r) => ROLES[r.userRole] || r.userRole },
          { label: "Action", value: (r) => r.label }, { label: "Objet", value: (r) => r.ref || "" }, { label: "IP", value: (r) => r.ip },
        ])}>Export CSV</button>
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Actions aujourd'hui" value={sm.today ?? "—"} icon={Activity} trend={actTrend} />
        <StatCard label="Personnes actives aujourd'hui" value={sm.activeToday ?? "—"} icon={Users} tone="blue" trend={dailyTrend([], { days: 14 }).map((d) => ({ ...d, v: peopleTrend.find((p) => p.date === d.date)?.v || 0 }))} />
        <StatCard label="Échecs de connexion (7 j)" value={sm.failed ?? "—"} icon={ShieldAlert} tone={sm.failed > 5 ? "red" : "amber"} trend={failTrend} />
        <StatCard label="Lignes affichées" value={rows.length} icon={ScrollText} tone="slate" sub="selon les filtres" />
      </div>
      {data?.users?.length > 0 && (
        <div className="card mb-6 p-5">
          <p className="label mb-3">Activité par personne · 30 derniers jours</p>
          <div className="flex flex-wrap gap-2">
            {data.users.filter((u) => u.role !== "public").map((u) => (
              <button key={u.name + u.role} onClick={() => setF({ ...f, user: f.user === u.name ? "" : u.name })}
                className={`border px-3 py-2 text-left text-sm transition ${f.user === u.name ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:border-slate-300"}`}>
                <p className="font-semibold">{u.name}</p>
                <p className="text-xs text-slate-500"><span className={ROLE_C[u.role]}>{ROLES[u.role] || u.role}</span> · {u.actions} action(s) · {dateFr(u.last, true)}</p>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="card mb-4 flex flex-wrap gap-2 p-3">
        <input className="input min-w-56 flex-1" placeholder="Rechercher (action, n° de document, personne)…" value={f.q} onChange={set("q")} />
        <select className="input w-auto" value={f.action} onChange={set("action")}>
          <option value="">Toutes actions</option>
          {Object.entries(ACTIONS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select className="input w-auto" value={f.entity} onChange={set("entity")}>
          <option value="">Tous objets</option>
          {(data?.entities || []).map((e) => <option key={e}>{e}</option>)}
        </select>
        <input type="date" className="input w-auto" value={f.from} onChange={set("from")} />
        <input type="date" className="input w-auto" value={f.to} onChange={set("to")} />
        {f.user && <button className="btn-ghost" onClick={() => setF({ ...f, user: "" })}>× {f.user}</button>}
      </div>
      <div className="card overflow-x-auto">
        {loading && !data ? <Loading /> : rows.length === 0 ? <Empty label="Aucune activité pour ces filtres" /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Qui</th><th>Action</th><th>Objet</th><th>IP</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const [l, Icon, c] = ACTIONS[r.action] || [r.action, Activity, "bg-slate-100"];
                return (
                  <tr key={r._id}>
                    <td className="whitespace-nowrap text-xs">{dateFr(r.createdAt, true)}</td>
                    <td><p className="font-semibold">{r.userName}</p><p className={`text-xs ${ROLE_C[r.userRole] || "text-slate-400"}`}>{ROLES[r.userRole] || r.userRole}</p></td>
                    <td><span className={`badge mr-2 gap-1 ${c}`}><Icon size={11} />{l}</span><span className="text-sm">{r.label}</span></td>
                    <td className="font-mono text-xs">{r.ref || "—"}</td>
                    <td className="text-xs text-slate-400">{r.ip}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
