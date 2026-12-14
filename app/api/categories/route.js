import { route, ok, body, fail } from "@/lib/api";
import { Category, Product } from "@/models";
import { slugify } from "@/lib/format";
import { prepareImages, withImages } from "@/lib/gallery";

export const GET = route(async ({ session }) => {
  const q = session?.role === "admin" ? {} : { active: true };
  const items = await Category.find(q).sort({ order: 1, name: 1 }).lean();
  const counts = await Product.aggregate([{ $match: { active: true } }, { $group: { _id: "$category", n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return ok({ items: items.map((c) => ({ ...withImages(c), count: map[String(c._id)] || 0 })) });
});

export const POST = route(async ({ req }) => {
  const d = await body(req);
  if (!d.name) fail(400, "Nom requis");
  d.slug = d.slug || slugify(d.name);
  for (const k of Object.keys(d)) if (d[k] === "") d[k] = undefined;
  await prepareImages(d, "categories");
  delete d.$unset;
  return ok({ item: await Category.create(d) }, 201);
}, { roles: ["admin"] });
