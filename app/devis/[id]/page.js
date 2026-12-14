import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Quote } from "@/models";
import { quoteScope } from "@/lib/quotes";
import { loadSettings, plain } from "@/lib/server-data";
import { money, dateFr } from "@/lib/format";
import { QUOTE_STATUS, quoteStatus } from "@/lib/constants";
import PrintButton from "@/components/PrintButton";
import Wordmark from "@/components/Wordmark";

export const dynamic = "force-dynamic";
export const metadata = { title: "Devis" };

export default async function Page({ params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/connexion?next=/devis/${id}`);
  if (!["admin", "commercial", "client"].includes(session.role)) redirect("/equipe");
  await connectDB();
  const q = plain(await Quote.findOne({ _id: id, ...(await quoteScope(session)) }).populate("customer").populate("commercial", "name phone email").lean());
  if (!q) notFound();
  const s = await loadSettings();
  const ht = q.total / (1 + (s.taxRate || 0) / 100);
  const st = quoteStatus(q);
  return (
    <div className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-3xl justify-end px-4"><PrintButton /></div>
      <div className="mx-auto max-w-3xl bg-white p-10 shadow print:shadow-none">
        <div className="flex items-start justify-between border-b-4 border-brand-500 pb-6">
          <div>
            <Wordmark size="lg" sub="Lubrifiants & fluides auto" />
            <p className="mt-3 text-sm text-slate-500">{s.address}</p>
            <p className="text-sm text-slate-500">{s.phone} · {s.email}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-bold uppercase text-brand-600">Devis</p>
            <p className="font-mono font-semibold">{q.number}</p>
            <p className="text-sm text-slate-500">Date : {dateFr(q.createdAt)}</p>
            <p className="text-sm font-semibold">Valable jusqu&apos;au {dateFr(q.validUntil)}</p>
            {st !== "envoye" && <p className="text-xs text-slate-400">{QUOTE_STATUS[st]?.label}</p>}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="label">Client</p>
            <p className="font-bold">{q.customerName}</p>
            {q.customer?.company && <p>{q.customer.company}</p>}
            <p>{q.customerPhone}</p>
            <p>{q.address} {q.city}</p>
            {q.customer?.taxId && <p>MF : {q.customer.taxId}</p>}
          </div>
          {q.commercial && (
            <div>
              <p className="label">Votre interlocuteur</p>
              <p className="font-bold">{q.commercial.name}</p>
              <p>{q.commercial.phone}</p>
              <p>{q.commercial.email}</p>
            </div>
          )}
        </div>
        <table className="mt-8 w-full text-sm">
          <thead><tr className="bg-ink-900 text-white"><th className="p-2 text-left">Désignation</th><th className="p-2 text-right">Qté</th><th className="p-2 text-right">P.U. TTC</th><th className="p-2 text-right">Total TTC</th></tr></thead>
          <tbody>
            {q.items.map((i, k) => (
              <tr key={k} className="border-b border-slate-200">
                <td className="p-2">{i.name}{i.sku && <span className="text-xs text-slate-400"> · {i.sku}</span>}</td>
                <td className="p-2 text-right">{i.qty}</td>
                <td className="p-2 text-right">{money(i.unitPrice, s.currency)}</td>
                <td className="p-2 text-right">{money(i.total, s.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-6 w-72 space-y-1 text-sm">
          <div className="flex justify-between"><span>Sous-total</span><span>{money(q.subtotal, s.currency)}</span></div>
          {q.discount > 0 && <div className="flex justify-between"><span>Remise</span><span>- {money(q.discount, s.currency)}</span></div>}
          <div className="flex justify-between"><span>Livraison</span><span>{q.deliveryFee ? money(q.deliveryFee, s.currency) : "Offerte"}</span></div>
          <div className="flex justify-between text-slate-500"><span>Total HT</span><span>{money(ht, s.currency)}</span></div>
          <div className="flex justify-between text-slate-500"><span>TVA {s.taxRate}%</span><span>{money(q.total - ht, s.currency)}</span></div>
          <div className="flex justify-between border-t-2 border-ink-900 pt-2 text-lg font-bold"><span>Total TTC</span><span>{money(q.total, s.currency)}</span></div>
        </div>
        {q.conditions && <div className="mt-8 border-l-4 border-brand-500 bg-slate-50 p-4 text-xs text-slate-600"><p className="mb-1 font-bold uppercase tracking-wide text-slate-500">Conditions</p>{q.conditions}</div>}
        <div className="mt-14 grid grid-cols-2 gap-10 text-sm">
          <div className="border-t border-slate-300 pt-2 text-center text-slate-500">Pour {s.companyName}</div>
          <div className="border-t border-slate-300 pt-2 text-center text-slate-500">Bon pour accord — date, signature & cachet</div>
        </div>
      </div>
    </div>
  );
}
