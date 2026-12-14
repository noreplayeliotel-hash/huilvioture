import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Order, Product } from "@/models";
import { loadSettings, plain } from "@/lib/server-data";
import { dateFr } from "@/lib/format";
import { DocShell, DocHeader, Signatures } from "@/components/stock/DocHeader";
export const metadata = { title: "Bon de préparation" };

export default async function Page({ params }) {
  const { id } = await params;
  await connectDB();
  const o = plain(await Order.findById(id).populate("livreur", "name").lean());
  if (!o) notFound();
  const prods = plain(await Product.find({ _id: { $in: o.items.map((i) => i.product) } }, "sku location volume unit").lean());
  const map = Object.fromEntries(prods.map((p) => [p._id, p]));
  const lines = o.items.map((i) => ({ ...i, ...map[i.product] })).sort((a, b) => String(a.location || "zz").localeCompare(String(b.location || "zz")));
  const s = await loadSettings();
  return (
    <DocShell>
      <DocHeader s={s} title="Bon de préparation" number={o.number} lines={[`Commande du ${dateFr(o.createdAt)}`, o.deliveryDate ? `Livraison prévue : ${dateFr(o.deliveryDate)}` : ""].filter(Boolean)} />
      <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
        <div><p className="label">Client</p><p className="font-bold">{o.customerName}</p><p>{o.customerPhone}</p></div>
        <div><p className="label">Livraison</p><p>{o.address}</p><p>{o.city}</p>{o.livreur && <p>Livreur : <b>{o.livreur.name}</b></p>}</div>
      </div>
      <p className="mt-6 text-xs text-slate-500">Lignes triées par emplacement pour un parcours rapide dans l&apos;entrepôt.</p>
      <table className="mt-2 w-full text-sm">
        <thead><tr className="border-b-2 border-ink-900 text-left"><th className="w-10 py-2">✓</th><th className="py-2">Emplacement</th><th className="py-2">Produit</th><th className="py-2">Réf.</th><th className="py-2 text-right">Quantité</th></tr></thead>
        <tbody>{lines.map((i) => (
          <tr key={i._id} className="border-b border-slate-200">
            <td className="py-3"><span className="inline-block h-5 w-5 border-2 border-ink-900" /></td>
            <td className="py-3 font-mono font-bold">{i.location || "—"}</td>
            <td className="py-3">{i.name}</td>
            <td className="py-3 text-xs">{i.sku}</td>
            <td className="py-3 text-right text-lg font-bold">{i.qty}</td>
          </tr>
        ))}</tbody>
        <tfoot><tr><td colSpan={4} className="py-3 text-right font-bold">Nombre d&apos;articles</td><td className="py-3 text-right text-lg font-bold">{o.items.reduce((s, i) => s + i.qty, 0)}</td></tr></tfoot>
      </table>
      {o.notes && <p className="mt-4 text-sm"><b>Note client :</b> {o.notes}</p>}
      <Signatures labels={["Préparé par", "Contrôlé / remis au livreur"]} />
    </DocShell>
  );
}
