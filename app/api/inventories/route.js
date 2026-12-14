import { route, ok, body } from "@/lib/api";
import { Inventory, Product, nextNumber } from "@/models";

const ROLES = ["admin", "magasinier"];

export const GET = route(async ({ query }) => {
  const q = query.status ? { status: query.status } : {};
  const items = await Inventory.find(q, "-lines.sku").populate("category", "name").sort({ createdAt: -1 }).limit(300).lean();
  return ok({
    items: items.map((i) => {
      const counted = i.lines.filter((l) => l.counted !== undefined && l.counted !== null);
      return {
        ...i, lines: undefined, total: i.lines.length, counted: counted.length,
        gap: counted.reduce((s, l) => s + (l.counted - l.expected), 0),
        gapValue: counted.reduce((s, l) => s + (l.counted - l.expected) * (l.unitCost || 0), 0),
      };
    }),
  });
}, { roles: ROLES });

// Ouvre un inventaire : photo du stock théorique de tous les produits actifs (ou d'une gamme)
export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  const pq = { active: true };
  if (d.category) pq.category = d.category;
  const products = await Product.find(pq, "name sku location stock costPrice").sort({ location: 1, name: 1 }).lean();
  const inv = await Inventory.create({
    number: await nextNumber("INV"),
    label: d.label || (d.category ? "Inventaire par gamme" : "Inventaire complet"),
    category: d.category || undefined,
    note: d.note,
    lines: products.map((p) => ({ product: p._id, productName: p.name, sku: p.sku, location: p.location, expected: p.stock, unitCost: p.costPrice })),
    createdBy: session.id, createdByName: session.name,
  });
  return ok({ item: inv }, 201);
}, { roles: ROLES });
