import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Order } from "@/models";
import { orderScope } from "@/lib/orders";
import { loadSettings, plain } from "@/lib/server-data";
import { money, dateFr } from "@/lib/format";
import { PAYMENT_METHODS, ORDER_STATUS } from "@/lib/constants";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Facture" };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  const { type } = await searchParams;
  const session = await getSession();
  if (!session) redirect(`/connexion?next=/facture/${id}`);
  await connectDB();
  const o = plain(await Order.findOne({ _id: id, ...(await orderScope(session)) }).populate("customer").populate("livreur", "name").lean());
  if (!o) notFound();
  const s = await loadSettings();
  const isBL = type === "bl";
  const ht = o.total / (1 + (s.taxRate || 0) / 100);
  const tva = o.total - ht;
  return (
    <div className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-3xl justify-end gap-2 px-4">
        <a href={`/facture/${id}${isBL ? "" : "?type=bl"}`} className="btn-ghost">{isBL ? "Voir la facture" : "Bon de livraison"}</a>
        <PrintButton />
      </div>
      <div className="mx-auto max-w-3xl bg-white p-10 shadow print:shadow-none">
        <div className="flex items-start justify-between border-b-4 border-brand-500 pb-6">
          <div>
            <p className="text-2xl font-extrabold text-ink-900">{s.companyName}</p>
            <p className="text-sm text-slate-500">{s.address}</p>
            <p className="text-sm text-slate-500">{s.phone} · {s.email}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold uppercase text-brand-600">{isBL ? "Bon de livraison" : "Facture"}</p>
            <p className="font-mono font-semibold">{isBL ? "BL" : "FAC"}-{o.number.replace("CMD-", "")}</p>
            <p className="text-sm text-slate-500">Date : {dateFr(o.createdAt)}</p>
            <p className="text-sm text-slate-500">Statut : {ORDER_STATUS[o.status]?.label}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="label">Client</p>
            <p className="font-bold">{o.customerName}</p>
            {o.customer?.company && <p>{o.customer.company}</p>}
            <p>{o.customerPhone}</p>
            {o.customer?.taxId && <p>MF : {o.customer.taxId}</p>}
          </div>
          <div>
            <p className="label">Livraison</p>
            <p>{o.address}</p>
            <p>{o.city}</p>
            {o.livreur && <p>Livreur : {o.livreur.name}</p>}
          </div>
        </div>
        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="bg-ink-900 text-white">
              <th className="p-2 text-left">Désignation</th><th className="p-2 text-right">Qté</th>
              {!isBL && <><th className="p-2 text-right">P.U. TTC</th><th className="p-2 text-right">Total TTC</th></>}
            </tr>
          </thead>
          <tbody>
            {o.items.map((i, k) => (
              <tr key={k} className="border-b border-slate-200">
                <td className="p-2">{i.name}{i.sku && <span className="text-xs text-slate-400"> · {i.sku}</span>}</td>
                <td className="p-2 text-right">{i.qty}</td>
                {!isBL && <><td className="p-2 text-right">{money(i.unitPrice, s.currency)}</td><td className="p-2 text-right">{money(i.total, s.currency)}</td></>}
              </tr>
            ))}
          </tbody>
        </table>
        {!isBL && (
          <div className="ml-auto mt-6 w-72 space-y-1 text-sm">
            <div className="flex justify-between"><span>Sous-total</span><span>{money(o.subtotal, s.currency)}</span></div>
            {o.discount > 0 && <div className="flex justify-between"><span>Remise</span><span>- {money(o.discount, s.currency)}</span></div>}
            <div className="flex justify-between"><span>Livraison</span><span>{money(o.deliveryFee, s.currency)}</span></div>
            <div className="flex justify-between text-slate-500"><span>Total HT</span><span>{money(ht, s.currency)}</span></div>
            <div className="flex justify-between text-slate-500"><span>TVA {s.taxRate}%</span><span>{money(tva, s.currency)}</span></div>
            <div className="flex justify-between border-t-2 border-ink-900 pt-2 text-lg font-bold"><span>Total TTC</span><span>{money(o.total, s.currency)}</span></div>
            <div className="flex justify-between text-green-700"><span>Payé</span><span>{money(o.amountPaid, s.currency)}</span></div>
            <div className="flex justify-between font-semibold text-red-600"><span>Reste à payer</span><span>{money(o.total - o.amountPaid, s.currency)}</span></div>
            <p className="pt-2 text-xs text-slate-500">Mode de paiement : {PAYMENT_METHODS[o.paymentMethod]}</p>
          </div>
        )}
        <div className="mt-16 grid grid-cols-2 gap-10 text-sm">
          <div className="border-t border-slate-300 pt-2 text-center text-slate-500">Signature {s.companyName}</div>
          <div className="border-t border-slate-300 pt-2 text-center text-slate-500">Signature & cachet client</div>
        </div>
        <p className="mt-10 text-center text-xs text-slate-400">Merci pour votre confiance — {s.companyName}</p>
      </div>
    </div>
  );
}
