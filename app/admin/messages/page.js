"use client";
import CrudPage from "@/components/CrudPage";
import { api } from "@/lib/client";
import { dateFr } from "@/lib/format";
import { Check } from "lucide-react";

export default function Page() {
  return (
    <CrudPage
      title="Messages & demandes de devis"
      subtitle="Reçus via le formulaire de contact du site"
      endpoint="/api/messages"
      canCreate={false}
      canEdit={false}
      columns={[
        { label: "Date", render: (r) => <span className="text-xs">{dateFr(r.createdAt, true)}</span> },
        { label: "Nom", key: "name", render: (r) => <span className={r.read ? "" : "font-bold"}>{r.name}</span> },
        { label: "Contact", render: (r) => <div className="text-xs"><p>{r.phone}</p><p>{r.email}</p></div> },
        { label: "Sujet", key: "subject" },
        { label: "Message", render: (r) => <p className="max-w-md whitespace-pre-wrap text-xs">{r.message}</p> },
      ]}
      rowActions={(r, reload) =>
        !r.read && (
          <button className="rounded-md p-1.5 text-slate-500 hover:bg-green-50 hover:text-green-600" title="Marquer comme lu" onClick={async () => { await api(`/api/messages/${r._id}`, { method: "PUT", body: { read: true } }); reload(); }}>
            <Check size={16} />
          </button>
        )
      }
    />
  );
}
