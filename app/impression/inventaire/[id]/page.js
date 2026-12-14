import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Inventory } from "@/models";
import { loadSettings, plain } from "@/lib/server-data";
import { dateFr } from "@/lib/format";
import { INVENTORY_STATUS } from "@/lib/constants";
import { DocShell, DocHeader, Signatures } from "@/components/stock/DocHeader";
export const metadata = { title: "Feuille d'inventaire" };

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  const { blind } = await searchParams;
  await connectDB();
  const inv = plain(await Inventory.findById(id).lean());
  if (!inv) notFound();
  const s = await loadSettings();
  const showExpected = blind !== "1";
  return (
    <DocShell>
      <DocHeader s={s} title="Feuille d'inventaire" number={inv.number} lines={[inv.label, `Ouvert le ${dateFr(inv.createdAt, true)}`, INVENTORY_STATUS[inv.status]?.label]} />
      <p className="mt-6 text-xs text-slate-500">{showExpected ? "Le stock théorique est indiqué à titre de contrôle." : "Comptage à l'aveugle : le stock théorique n'est pas affiché."} Notez la quantité réellement présente.</p>
      <table className="mt-2 w-full text-sm">
        <thead><tr className="border-b-2 border-ink-900 text-left"><th className="py-2">Emplacement</th><th className="py-2">Produit</th><th className="py-2">Réf.</th>{showExpected && <th className="py-2 text-right">Théorique</th>}<th className="w-32 py-2 text-right">Compté</th></tr></thead>
        <tbody>{inv.lines.map((l) => (
          <tr key={l._id} className="border-b border-slate-200">
            <td className="py-2.5 font-mono font-bold">{l.location || "—"}</td>
            <td className="py-2.5">{l.productName}</td>
            <td className="py-2.5 text-xs">{l.sku}</td>
            {showExpected && <td className="py-2.5 text-right">{l.expected}</td>}
            <td className="py-2.5 text-right">{l.counted ?? <span className="inline-block h-6 w-24 border-b border-slate-400" />}</td>
          </tr>
        ))}</tbody>
      </table>
      <Signatures labels={["Compté par", "Vérifié par"]} />
    </DocShell>
  );
}
