import { route, ok, body, fail, escapeRegex } from "@/lib/api";
import { Product, Category, StockMovement } from "@/models";
import { slugify } from "@/lib/format";
import { prepareImages, withImages } from "@/lib/gallery";

export const GET = route(async ({ session, query }) => {
  const staff = session && ["admin", "commercial", "livreur", "magasinier"].includes(session.role);
  const q = {};
  if (!staff || query.public === "1") q.active = true;
  if (query.active === "true") q.active = true;
  if (query.category) {
    const cat = /^[a-f0-9]{24}$/.test(query.category) ? { _id: query.category } : { slug: query.category };
    const c = await Category.findOne(cat).lean();
    q.category = c?._id || null;
  }
  if (query.featured) q.featured = true;
  if (query.viscosity) q.viscosity = query.viscosity;
  if (query.brand) q.brand = query.brand;
  if (query.lowStock) q.$expr = { $lte: ["$stock", "$minStock"] };
  if (query.q) {
    const r = { $regex: escapeRegex(query.q), $options: "i" };
    q.$or = [{ name: r }, { brand: r }, { viscosity: r }, { sku: r }, { usage: r }, { usageAr: r }, { descriptionAr: r }];
  }
  const sorts = { price_asc: { price: 1 }, price_desc: { price: -1 }, name: { name: 1 }, stock: { stock: 1 } };
  let projection = staff && ["admin", "magasinier"].includes(session.role) ? "" : "-costPrice";
  const items = await Product.find(q, projection)
    .populate("category", "name nameAr slug color")
    .sort(sorts[query.sort] || { featured: -1, name: 1 })
    .limit(Math.min(parseInt(query.limit || "1000", 10), 2000))
    .lean();
  return ok({ items: items.map(withImages) });
});

export const POST = route(async ({ req, session }) => {
  const d = await body(req);
  if (!d.name || d.price === undefined) fail(400, "Nom et prix requis");
  d.slug = d.slug || slugify(`${d.name}-${d.volume || ""}${d.unit || ""}`);
  if (await Product.findOne({ slug: d.slug })) d.slug += "-" + Date.now().toString(36);
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  await prepareImages(d);
  delete d.$unset;
  const initial = Number(d.stock || 0);
  const p = await Product.create(d);
  if (initial > 0)
    await StockMovement.create({ product: p._id, productName: p.name, type: "entree", qty: initial, stockAfter: initial, reason: "Stock initial", user: session.id, userName: session.name });
  return ok({ item: p }, 201);
}, { roles: ["admin"] });
