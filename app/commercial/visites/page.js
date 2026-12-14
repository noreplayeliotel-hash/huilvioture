"use client";
import CrudPage from "@/components/CrudPage";
import { useFetch } from "@/lib/client";
import { VISIT_OUTCOMES } from "@/lib/constants";
import { dateFr, todayISO } from "@/lib/format";

export default function Page() {
  const { data } = useFetch("/api/customers");
  const customers = (data?.items || []).map((c) => ({ value: c._id, label: `${c.name} — ${c.city || ""}` }));
  return (
    <CrudPage
      title="Mes visites"
      subtitle="Journal de prospection et de suivi clients"
      endpoint="/api/visits"
      defaults={{ date: todayISO(), outcome: "interesse" }}
      columns={[
        { label: "Date", render: (r) => dateFr(r.date) },
        { label: "Client", key: "customerName", render: (r) => <b>{r.customerName}</b> },
        { label: "Résultat", render: (r) => <span className="badge bg-blue-50 text-blue-700">{VISIT_OUTCOMES[r.outcome]}</span> },
        { label: "Notes", render: (r) => <p className="max-w-sm text-xs">{r.notes}</p> },
        { label: "Prochaine visite", render: (r) => dateFr(r.nextVisit) },
      ]}
      fields={[
        { name: "customer", label: "Client", type: "select", options: customers, required: true, hidden: (f, editing) => editing },
        { name: "date", label: "Date", type: "date", required: true },
        { name: "outcome", label: "Résultat", type: "select", options: VISIT_OUTCOMES, required: true },
        { name: "nextVisit", label: "Prochaine visite", type: "date" },
        { name: "notes", label: "Compte rendu", type: "textarea" },
      ]}
    />
  );
}
