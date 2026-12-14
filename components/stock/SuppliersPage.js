"use client";
import CrudPage from "@/components/CrudPage";
import { CITIES } from "@/lib/constants";

export default function SuppliersPage({ canDelete }) {
  return (
    <CrudPage
      title="Fournisseurs"
      subtitle="Fabricants, importateurs et grossistes qui vous livrent"
      endpoint="/api/suppliers"
      csvName="fournisseurs"
      canDelete={canDelete}
      defaults={{ active: true }}
      columns={[
        { label: "Fournisseur", key: "name", render: (r) => <><b>{r.name}</b>{r.brands && <p className="text-xs text-slate-500">{r.brands}</p>}</> },
        { label: "Contact", key: "contact" },
        { label: "Téléphone", key: "phone" },
        { label: "Ville", key: "city" },
        { label: "Conditions", key: "paymentTerms" },
        { label: "État", render: (r) => <span className={`badge ${r.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>{r.active ? "Actif" : "Inactif"}</span> },
      ]}
      fields={[
        { name: "name", label: "Raison sociale", required: true },
        { name: "contact", label: "Interlocuteur" },
        { name: "phone", label: "Téléphone" },
        { name: "email", label: "Email", type: "email" },
        { name: "address", label: "Adresse" },
        { name: "city", label: "Ville", type: "select", options: CITIES },
        { name: "taxId", label: "Matricule fiscal" },
        { name: "paymentTerms", label: "Conditions de paiement", placeholder: "30 jours fin de mois" },
        { name: "brands", label: "Marques / gammes fournies", full: true },
        { name: "notes", label: "Notes", type: "textarea" },
        { name: "active", label: "Actif", type: "checkbox", toggleLabel: "Proposé dans les réceptions" },
      ]}
    />
  );
}
