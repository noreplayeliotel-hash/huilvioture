import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Customer, Order, Payment } from "@/models";
import { loadSettings, plain } from "@/lib/server-data";
import { money, dateFr } from "@/lib/format";
import { ORDER_STATUS, PAYMENT_METHODS } from "@/lib/constants";
import PrintButton from "@/components/PrintButton";
import Wordmark from "@/components/Wordmark";

export const dynamic = "force-dynamic";
export const metadata = { title: "Relevé de compte" };

// Relevé de compte client : factures, règlements, solde (à envoyer lors d'une relance)
export default async function Page({ params }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || !["admin", "commercial"].includes(session.role)) redirect("/equipe");
  await connectDB();
  const c = plain(await Customer.findById(id).lean());
  if (!c) notFound();
  if (session.role === "commercial" && String(c.commercial) !== session.id) notFound();
  const since = new Date(Date.now() - 180 * 86400000);
  const [orders, payments] = await Promise.all([
    Order.find({ customer: id, status: { $ne: "annulee" }, createdAt: { $gte: since } }).sort({ createdAt: 1 }).lean(),
    Payment.find({ customer: id, createdAt: { $gte: since } }).sort({ createdAt: 1 }).lean(),
  ]);
  const unpaid = orders.filter((o) => o.status === "livree" && o.total - (o.amountPaid || 0) > 0.001);
  const lines = [
    ...orders.map((o) => ({ at: o.deliveredAt || o.createdAt, label: `Commande ${o.number} (${ORDER_STATUS[o.status]?.label})`, debit: o.total, credit: 0 })),
    ...payments.map((p) => ({ at: p.date || p.createdAt, label: `Règlement ${PAYMENT_METHODS[p.method] || p.method}${p.orderNumber ? ` · ${p.orderNumber}` : ""}`, debit: 0, credit: p.amount })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at));
  let bal = 0;
  const s = await loadSettings();
  const due = unpaid.reduce((a, o) => a + o.total - (o.amountPaid || 0), 0);
  return (
    <div className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-3xl justify-end px-4"><PrintButton /></div>
      <div className="mx-auto max-w-3xl bg-white p-10 shadow print:shadow-none">
        <div className="flex items-start justify-between border-b-4 border-brand-500 pb-6">
          <div><Wordmark size="lg" sub="Lubrifiants & fluides auto" /><p className="mt-3 text-sm text-slate-500">{s.address} · {s.phone}</p></div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold uppercase text-brand-600">Relevé de compte</p>
            <p className="text-sm text-slate-500">Édité le {dateFr(new Date())}</p>
            <p className="text-sm text-slate-500">Période : 6 derniers mois</p>
          </div>
        </div>
        <div className="mt-6 text-sm"><p className="label">Client</p><p className="font-bold">{c.name}</p>{c.company && <p>{c.company}</p>}<p>{c.phone} · {c.address} {c.city}</p>{c.taxId && <p>MF : {c.taxId}</p>}</div>
        <table className="mt-6 w-full text-sm">
          <thead><tr className="bg-ink-900 text-white"><th className="p-2 text-left">Date</th><th className="p-2 text-left">Opération</th><th className="p-2 text-right">Débit</th><th className="p-2 text-right">Crédit</th><th className="p-2 text-right">Solde</th></tr></thead>
          <tbody>
            {lines.map((l, k) => { bal += l.debit - l.credit; return (
              <tr key={k} className="border-b border-slate-200"><td className="p-2">{dateFr(l.at)}</td><td className="p-2">{l.label}</td><td className="p-2 text-right">{l.debit ? money(l.debit) : ""}</td><td className="p-2 text-right">{l.credit ? money(l.credit) : ""}</td><td className="p-2 text-right font-semibold">{money(bal)}</td></tr>
            ); })}
          </tbody>
        </table>
        <div className="mt-8">
          <p className="label">Factures restant à régler</p>
          {unpaid.length === 0 ? <p className="text-sm text-green-700">Aucune facture impayée. Merci !</p> : (
            <table className="w-full text-sm">
              <tbody>{unpaid.map((o) => <tr key={String(o._id)} className="border-b border-slate-100"><td className="py-1.5">{o.number}</td><td>livrée le {dateFr(o.deliveredAt)}</td><td className="text-right">{money(o.total)}</td><td className="text-right font-semibold text-red-600">{money(o.total - (o.amountPaid || 0))}</td></tr>)}</tbody>
            </table>
          )}
          <div className="ml-auto mt-4 flex w-72 justify-between border-t-2 border-ink-900 pt-2 text-lg font-bold"><span>Total dû</span><span>{money(due)}</span></div>
        </div>
        <p className="mt-10 text-xs text-slate-500">Merci de régler le solde dans les meilleurs délais. Pour toute question : {s.phone} · {s.email}.</p>
      </div>
    </div>
  );
}
