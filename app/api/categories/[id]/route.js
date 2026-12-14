import { route, ok, fail, body } from "@/lib/api";
import { Category, Product } from "@/models";
import { prepareImages, dropRemoved, withImages } from "@/lib/gallery";

export const GET = route(async ({ params }) => {
  const c = await Category.findById(params.id).lean();
  if (!c) fail(404, "Catégorie introuvable");
  return ok({ item: withImages(c) });
});

export const PUT = route(async ({ req, params }) => {
  const d = await body(req);
  for (const k of ["_id", "createdAt", "updatedAt", "__v", "count"]) delete d[k];
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  const before = await Category.findById(params.id, "image images").lean();
  if (!before) fail(404, "Catégorie introuvable");
  await prepareImages(d, "categories");
  const c = await Category.findByIdAndUpdate(params.id, d, { returnDocument: "after", runValidators: true });
  await dropRemoved(before, c);
  return ok({ item: withImages(c.toObject()) });
}, { roles: ["admin"] });

export const DELETE = route(async ({ params }) => {
  if (await Product.exists({ category: params.id })) fail(400, "Des produits utilisent cette catégorie");
  const c = await Category.findByIdAndDelete(params.id).lean();
  if (c) await dropRemoved(c, null);
  return ok({ ok: true });
}, { roles: ["admin"] });
