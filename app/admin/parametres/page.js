"use client";
import { useEffect, useState } from "react";
import { api, useFetch } from "@/lib/client";
import { useToast } from "@/components/Toast";
import { PageHeader, Loading, Spinner } from "@/components/ui";
import { FormGrid } from "@/components/CrudPage";

const FIELDS = [
  { name: "companyName", label: "Nom de l'entreprise", required: true },
  { name: "slogan", label: "Slogan" },
  { name: "phone", label: "Téléphone" },
  { name: "email", label: "Email", type: "email" },
  { name: "address", label: "Adresse", full: true },
  { name: "openingHours", label: "Horaires" },
  { name: "addressAr", label: "Adresse en arabe (site)", full: true, dir: "rtl" },
  { name: "openingHoursAr", label: "Horaires en arabe (site)", dir: "rtl" },
  { name: "currency", label: "Devise", hint: "DT, TND, €…" },
  { name: "taxRate", label: "Taux TVA (%)", type: "number", hint: "Prix saisis TTC ; utilisé pour la facture" },
  { name: "deliveryFee", label: "Frais de livraison site (DT)", type: "number" },
  { name: "freeDeliveryFrom", label: "Livraison offerte dès (DT)", type: "number" },
];

export default function Page() {
  const { toast } = useToast();
  const { data } = useFetch("/api/settings");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data?.item) setForm(data.item); }, [data]);
  if (!form) return <Loading />;
  return (
    <div className="max-w-3xl">
      <PageHeader title="Paramètres" subtitle="Informations de l'entreprise, livraison et facturation" />
      <form className="card p-6" onSubmit={async (e) => {
        e.preventDefault(); setSaving(true);
        try { await api("/api/settings", { method: "PUT", body: form }); toast("Paramètres enregistrés"); } catch (err) { toast(err.message, "error"); } finally { setSaving(false); }
      }}>
        <FormGrid fields={FIELDS} form={form} setForm={setForm} />
        <div className="mt-6 flex justify-end"><button className="btn-primary" disabled={saving}>{saving && <Spinner />} Enregistrer</button></div>
      </form>
    </div>
  );
}
