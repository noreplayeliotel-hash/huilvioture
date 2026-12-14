import { route, ok, body, fail } from "@/lib/api";
import { Product, Order } from "@/models";
import { prepareImages, dropRemoved, withImages } from "@/lib/gallery";

const find = (id) => (/^[a-f0-9]{24}$/.test(id) ? Product.findById(id) : Product.findOne({ slug: id }));

export const GET = route(async ({ params, session }) => {
  const p = await find(params.id).populate("category", "name nameAr slug color").lean();
  if (!p) fail(404, "Produit introuvable");
  if (!["admin", "magasinier"].includes(session?.role)) delete p.costPrice;
  return ok({ item: withImages(p) });
});

export const PUT = route(async ({ req, params }) => {
  const d = await body(req);
  delete d.stock; // le stock se modifie via les mouvements de stock
  delete d._id;
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  const before = await Product.findById(params.id, "image images").lean();
  if (!before) fail(404, "Produit introuvable");
  await prepareImages(d);
  const p = await Product.findByIdAndUpdate(params.id, d, { returnDocument: "after", runValidators: true });
  await dropRemoved(before, p);
  return ok({ item: p });
}, { roles: ["admin"] });

export const DELETE = route(async ({ params }) => {
  const used = await Order.exists({ "items.product": params.id });
  if (used) {
    await Product.findByIdAndUpdate(params.id, { active: false });
    return ok({ ok: true, archived: true, message: "Produit utilisé dans des commandes : il a été désactivé." });
  }
  const p = await Product.findByIdAndDelete(params.id);
  if (p) await dropRemoved(p, null);
  return ok({ ok: true });
}, { roles: ["admin"] });
