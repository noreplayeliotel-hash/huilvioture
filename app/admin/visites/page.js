"use client";
import CrudPage from "@/components/CrudPage";
import { useFetch } from "@/lib/client";
import { VISIT_OUTCOMES } from "@/lib/constants";
import { dateFr } from "@/lib/format";

export default function Page() {
  const { data } = useFetch("/api/users?role=commercial");
  return (
    <CrudPage
      title="Visites commerciales"
      subtitle="Prospection et suivi terrain des commerciaux"
      endpoint="/api/visits"
      csvName="visites"
      canCreate={false}
      filters={[{ name: "commercial", label: "Tous commerciaux", options: (data?.items || []).map((u) => ({ value: u._id, label: u.name })) }]}
      columns={[
        { label: "Date", csv: (r) => dateFr(r.date, true), render: (r) => dateFr(r.date, true) },
        { label: "Commercial", key: "commercialName" },
        { label: "Client", key: "customerName", render: (r) => <b>{r.customerName}</b> },
        { label: "Résultat", csv: (r) => VISIT_OUTCOMES[r.outcome], render: (r) => <span className="badge bg-blue-50 text-blue-700">{VISIT_OUTCOMES[r.outcome]}</span> },
        { label: "Notes", key: "notes", render: (r) => <p className="max-w-sm text-xs">{r.notes}</p> },
        { label: "Prochaine visite", csv: (r) => dateFr(r.nextVisit), render: (r) => dateFr(r.nextVisit) },
      ]}
      fields={[
        { name: "date", label: "Date", type: "date" },
        { name: "outcome", label: "Résultat", type: "select", options: VISIT_OUTCOMES },
        { name: "nextVisit", label: "Prochaine visite", type: "date" },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
    />
  );
}
