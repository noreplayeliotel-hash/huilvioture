"use client";
import { useRouter } from "next/navigation";
import CrudPage from "./CrudPage";
import { useFetch } from "@/lib/client";
import { money, dateFr } from "@/lib/format";
import { CUSTOMER_TYPES, CITIES } from "@/lib/constants";

export default function CustomersPage({ role }) {
  const router = useRouter();
  const { data } = useFetch(role === "admin" ? "/api/users?role=commercial" : null);
  const commerciaux = (data?.items || []).map((u) => ({ value: u._id, label: u.name }));
  const base = role === "admin" ? "/admin" : "/commercial";
  return (
    <CrudPage
      title={role === "admin" ? "Clients" : "Mes clients"}
      subtitle="Particuliers, garages, stations, revendeurs, flottes…"
      endpoint="/api/customers"
      csvName="clients"
      canDelete={role === "admin"}
      onRowClick={(r) => router.push(`${base}/clients/${r._id}`)}
      filters={[
        { name: "type", label: "Tous types", options: CUSTOMER_TYPES },
        { name: "city", label: "Toutes villes", options: CITIES },
        ...(role === "admin" ? [{ name: "commercial", label: "Tous commerciaux", options: commerciaux }] : []),
      ]}
      defaults={{ type: "garage", active: true }}
      toForm={(r) => ({ ...r, commercial: r.commercial?._id || r.commercial })}
      toBody={({ orders, revenue, debt, lastOrder, ...f }) => f}
      columns={[
        { label: "Client", key: "name", render: (r) => <div><p className="font-semibold">{r.name}</p>{r.company && <p className="text-xs text-slate-500">{r.company}</p>}</div> },
        { label: "Type", key: "type", render: (r) => <span className="badge bg-blue-50 text-blue-700">{CUSTOMER_TYPES[r.type] || r.type}</span> },
        { label: "Téléphone", key: "phone" },
        { label: "Ville", key: "city" },
        ...(role === "admin" ? [{ label: "Commercial", csv: (r) => r.commercial?.name, render: (r) => r.commercial?.name || "—" }] : []),
        { label: "Cmd", key: "orders", align: "right" },
        { label: "CA", key: "revenue", align: "right", render: (r) => money(r.revenue) },
        { label: "Reste dû", key: "debt", align: "right", render: (r) => <span className={r.debt > 0.001 ? "font-bold text-red-600" : "text-slate-400"}>{money(r.debt)}</span> },
        { label: "Dernière cmd", csv: (r) => dateFr(r.lastOrder), render: (r) => <span className="text-xs">{dateFr(r.lastOrder)}</span> },
      ]}
      fields={[
        { name: "name", label: "Nom / Raison sociale", required: true },
        { name: "company", label: "Société" },
        { name: "type", label: "Type", type: "select", options: CUSTOMER_TYPES, required: true },
        { name: "phone", label: "Téléphone", required: true },
        { name: "email", label: "Email", type: "email" },
        { name: "city", label: "Ville", type: "select", options: CITIES },
        { name: "address", label: "Adresse", full: true },
        { name: "taxId", label: "Matricule fiscal" },
        { name: "creditLimit", label: "Plafond de crédit (DT)", type: "number" },
        ...(role === "admin" ? [{ name: "commercial", label: "Commercial attitré", type: "select", options: commerciaux }] : []),
        { name: "notes", label: "Notes", type: "textarea" },
        { name: "active", label: "Actif", type: "checkbox" },
      ]}
    />
  );
}
