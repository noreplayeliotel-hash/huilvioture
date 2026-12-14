"use client";
import CrudPage from "@/components/CrudPage";
import { money, dateFr } from "@/lib/format";
import { PROMO_TYPES, PROMO_CHANNELS } from "@/lib/constants";

export default function Page() {
  return (
    <CrudPage
      title="Codes promo"
      subtitle="Remises utilisables au panier du site et/ou par l'équipe à la saisie d'une commande"
      endpoint="/api/promos"
      csvName="codes-promo"
      canDelete
      defaults={{ type: "percent", channel: "tous", active: true, minAmount: 0 }}
      toBody={(f) => ({ ...f, code: String(f.code || "").toUpperCase().replace(/\s+/g, "") })}
      columns={[
        { label: "Code", key: "code", render: (r) => <><b className="font-mono text-brand-700">{r.code}</b>{r.label && <p className="text-xs text-slate-500">{r.label}</p>}</> },
        { label: "Remise", render: (r) => r.type === "percent" ? `${r.value} %${r.maxDiscount ? ` (max ${money(r.maxDiscount)})` : ""}` : money(r.value) },
        { label: "Minimum", render: (r) => (r.minAmount ? money(r.minAmount) : "—") },
        { label: "Période", render: (r) => <span className="text-xs">{r.startsAt ? dateFr(r.startsAt) : "…"} → {r.endsAt ? dateFr(r.endsAt) : "…"}</span> },
        { label: "Canal", render: (r) => PROMO_CHANNELS[r.channel] },
        { label: "Utilisations", align: "right", render: (r) => `${r.uses || 0}${r.maxUses ? ` / ${r.maxUses}` : ""}` },
        { label: "État", render: (r) => {
          const expired = r.endsAt && new Date(r.endsAt).getTime() + 86400000 < Date.now();
          const full = r.maxUses && r.uses >= r.maxUses;
          const [l, c] = !r.active ? ["Désactivé", "bg-slate-100 text-slate-500"] : expired ? ["Expiré", "bg-amber-100 text-amber-800"] : full ? ["Épuisé", "bg-amber-100 text-amber-800"] : ["Actif", "bg-green-100 text-green-700"];
          return <span className={`badge ${c}`}>{l}</span>;
        } },
      ]}
      fields={[
        { name: "code", label: "Code", required: true, placeholder: "ETE2026", hint: "Lettres et chiffres, sans espace" },
        { name: "label", label: "Libellé interne", placeholder: "Promo été garages" },
        { name: "type", label: "Type de remise", type: "select", options: PROMO_TYPES, required: true },
        { name: "value", label: "Valeur", type: "number", required: true, hint: "10 = 10 % ou 10 DT selon le type" },
        { name: "minAmount", label: "Montant minimum d'achat (DT)", type: "number" },
        { name: "maxDiscount", label: "Remise maximum (DT)", type: "number", hint: "Pour les pourcentages, facultatif" },
        { name: "startsAt", label: "Début", type: "date" },
        { name: "endsAt", label: "Fin (incluse)", type: "date" },
        { name: "maxUses", label: "Nombre d'utilisations max", type: "number", hint: "Vide = illimité" },
        { name: "channel", label: "Utilisable sur", type: "select", options: PROMO_CHANNELS },
        { name: "active", label: "Actif", type: "checkbox", toggleLabel: "Code utilisable" },
      ]}
    />
  );
}
