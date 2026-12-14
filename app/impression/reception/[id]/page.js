import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Purchase } from "@/models";
import { loadSettings, plain } from "@/lib/server-data";
import { money, dateFr } from "@/lib/format";
import { PURCHASE_STATUS } from "@/lib/constants";
import { DocShell, DocHeader, Signatures } from "@/components/stock/DocHeader";
export const metadata = { title: "Bon de réception" };

export default async function Page({ params }) {
  const { id } = await params;
  await connectDB();
  const p = plain(await Purchase.findById(id).populate("supplier").lean());
  if (!p) notFound();
  const s = await loadSettings();
  return (
    <DocShell>
      <DocHeader s={s} title="Bon de réception" number={p.number} lines={[`Date : ${dateFr(p.date)}`, `État : ${PURCHASE_STATUS[p.status]?.label}`]} />
      <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
        <div>
          <p className="label">Fournisseur</p>
          <p className="font-bold">{p.supplierName || "—"}</p>
          {p.supplier?.address && <p>{p.supplier.address} {p.supplier.city}</p>}
          {p.supplier?.phone && <p>{p.supplier.phone}</p>}
          {p.supplier?.taxId && <p>MF : {p.supplier.taxId}</p>}
        </div>
        <div>
          <p className="label">Références</p>
          {p.invoiceRef && <p>Facture / BL fournisseur : <b>{p.invoiceRef}</b></p>}
          <p>Saisi par : {p.createdByName}</p>
          {p.receivedByName && <p>Réceptionné par : <b>{p.receivedByName}</b> le {dateFr(p.receivedAt, true)}</p>}
        </div>
      </div>
      <table className="mt-8 w-full text-sm">
        <thead><tr className="border-b-2 border-ink-900 text-left"><th className="py-2">Produit</th><th className="py-2 text-right">Quantité</th><th className="py-2 text-right">Prix unit. HT</th><th className="py-2 text-right">Total</th></tr></thead>
        <tbody>{p.items.map((i) => <tr key={i._id} className="border-b border-slate-200"><td className="py-2">{i.productName}</td><td className="py-2 text-right">{i.qty}</td><td className="py-2 text-right">{money(i.unitCost)}</td><td className="py-2 text-right">{money(i.total)}</td></tr>)}</tbody>
        <tfoot><tr><td colSpan={3} className="py-3 text-right font-bold">Total</td><td className="py-3 text-right text-lg font-bold">{money(p.total)}</td></tr></tfoot>
      </table>
      {p.note && <p className="mt-4 text-sm"><b>Remarque :</b> {p.note}</p>}
      <Signatures labels={["Livreur du fournisseur", "Magasinier (réception conforme)"]} />
    </DocShell>
  );
}
