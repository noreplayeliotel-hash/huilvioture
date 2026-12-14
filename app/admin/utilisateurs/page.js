"use client";
import CrudPage from "@/components/CrudPage";
import { ROLES } from "@/lib/constants";
import { dateFr } from "@/lib/format";

const COLORS = { admin: "bg-brand-100 text-brand-800", commercial: "bg-blue-100 text-blue-800", livreur: "bg-purple-100 text-purple-800", magasinier: "bg-amber-100 text-amber-800", client: "bg-slate-100 text-slate-700" };

export default function Page() {
  return (
    <CrudPage
      title="Équipe & comptes"
      subtitle="Administrateurs, commerciaux, magasiniers, livreurs et comptes clients du site"
      endpoint="/api/users"
      filters={[{ name: "role", label: "Équipe (hors clients)", options: ROLES }]}
      defaults={{ role: "commercial", active: true, commissionRate: 0, monthlyTarget: 0 }}
      toBody={(f) => { const { password, ...rest } = f; return password ? { ...rest, password } : rest; }}
      toForm={(r) => ({ ...r, password: "" })}
      columns={[
        { label: "Nom", key: "name", render: (r) => <b>{r.name}</b> },
        { label: "Rôle", key: "role", render: (r) => <span className={`badge ${COLORS[r.role]}`}>{ROLES[r.role]}</span> },
        { label: "Email", key: "email" },
        { label: "Téléphone", key: "phone" },
        { label: "Zone", key: "zone" },
        { label: "Commission", key: "commissionRate", align: "right", render: (r) => (r.role === "commercial" ? `${r.commissionRate || 0} %` : "—") },
        { label: "Dernière connexion", render: (r) => <span className="text-xs">{dateFr(r.lastLogin, true)}</span> },
        { label: "État", render: (r) => <span className={`badge ${r.active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{r.active ? "Actif" : "Désactivé"}</span> },
      ]}
      fields={[
        { name: "name", label: "Nom complet", required: true },
        { name: "role", label: "Rôle", type: "select", options: ROLES, required: true },
        { name: "email", label: "Email (identifiant)", type: "email", required: true },
        { name: "phone", label: "Téléphone" },
        { name: "password", label: "Mot de passe", type: "password", required: true, requiredOnCreateOnly: true, hint: "Laisser vide pour ne pas changer" },
        { name: "zone", label: "Zone / secteur", placeholder: "Tunis Nord, Sfax…" },
        { name: "vehicle", label: "Véhicule (livreur)", hidden: (f) => f.role !== "livreur" },
        { name: "commissionRate", label: "Commission (%)", type: "number", hidden: (f) => f.role !== "commercial" },
        { name: "monthlyTarget", label: "Objectif CA mensuel (DT)", type: "number", hidden: (f) => f.role !== "commercial" },
        { name: "active", label: "Actif", type: "checkbox", toggleLabel: "Peut se connecter" },
      ]}
    />
  );
}
