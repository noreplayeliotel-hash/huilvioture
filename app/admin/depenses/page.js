"use client";
import CrudPage from "@/components/CrudPage";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { money, dateFr, todayISO } from "@/lib/format";

export default function Page() {
  return (
    <CrudPage
      title="Dépenses"
      subtitle="Carburant, salaires, loyer, achats… pris en compte dans le résultat net journalier"
      endpoint="/api/expenses"
      csvName="depenses"
      searchPlaceholder="Filtrer…"
      filters={[{ name: "category", label: "Toutes catégories", options: EXPENSE_CATEGORIES }]}
      defaults={{ category: "carburant", date: todayISO() }}
      columns={[
        { label: "Date", csv: (r) => dateFr(r.date), render: (r) => dateFr(r.date) },
        { label: "Catégorie", csv: (r) => EXPENSE_CATEGORIES[r.category], render: (r) => <span className="badge bg-slate-100 text-slate-700">{EXPENSE_CATEGORIES[r.category] || r.category}</span> },
        { label: "Libellé", key: "label", render: (r) => <b>{r.label}</b> },
        { label: "Par", key: "userName" },
        { label: "Montant", key: "amount", align: "right", render: (r) => <b className="text-red-600">{money(r.amount)}</b> },
      ]}
      footer={(rows) => (
        <tr className="bg-slate-50 font-bold"><td colSpan={4} className="text-right">Total</td><td className="text-right text-red-600">{money(rows.reduce((s, r) => s + r.amount, 0))}</td><td /></tr>
      )}
      fields={[
        { name: "date", label: "Date", type: "date", required: true },
        { name: "category", label: "Catégorie", type: "select", options: EXPENSE_CATEGORIES, required: true },
        { name: "label", label: "Libellé", required: true, full: true },
        { name: "amount", label: "Montant (DT)", type: "number", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
    />
  );
}
