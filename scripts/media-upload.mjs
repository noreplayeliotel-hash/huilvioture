// Envoie sur Cloudinary les images de contenu et les enregistre dans la base :
//  - produits sans image  -> packshot généré (lubriplus/produits/<slug>)
//  - gammes sans image    -> photo par défaut (lubriplus/categories/<slug>)
// Usage : npm run media:upload            (ne touche pas aux images déjà définies)
//         npm run media:upload -- --force (régénère tout)
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { Product, Category } from "../models/index.js";
import { packshotSVG } from "../lib/packshot.js";
import { CATEGORY_SOURCES, unsplashUrl } from "../lib/images.js";

const FORCE = process.argv.includes("--force");
if (!process.env.CLOUDINARY_URL) { console.error("CLOUDINARY_URL manquant dans .env.local"); process.exit(1); }
if (!process.env.MONGODB_URI) { console.error("MONGODB_URI manquant dans .env.local"); process.exit(1); }
cloudinary.config({ secure: true });
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

const deliver = (r, t) => r.secure_url.replace("/image/upload/", `/image/upload/${t}/`);
let n = 0, errors = 0;

for (const c of await Category.find()) {
  if ((c.image || c.images?.length) && !FORCE) continue;
  const id = CATEGORY_SOURCES[c.slug];
  if (!id) continue;
  try {
    const r = await cloudinary.uploader.upload(unsplashUrl(id, 2000), { folder: "lubriplus/categories", public_id: c.slug, overwrite: true });
    c.image = deliver(r, "f_auto,q_auto,w_1600");
    c.images = [c.image];
    await c.save(); n++;
    console.log(`✓ gamme   ${c.slug}`);
  } catch (e) { errors++; console.error(`✗ gamme ${c.slug} : ${e.message || e.error?.message}`); }
}

const products = await Product.find().populate("category", "color");
for (const p of products) {
  if ((p.image || p.images?.length) && !FORCE) continue;
  try {
    const svg = packshotSVG(p.toObject());
    const r = await cloudinary.uploader.upload(`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, {
      folder: "lubriplus/produits", public_id: p.slug, overwrite: true, format: "png",
    });
    p.image = deliver(r, "f_auto,q_auto,w_800");
    p.images = [p.image];
    await p.save(); n++;
    console.log(`✓ produit ${p.slug}`);
  } catch (e) { errors++; console.error(`✗ produit ${p.slug} : ${e.message || e.error?.message}`); }
}

console.log(`${n} image(s) envoyée(s) sur Cloudinary${errors ? `, ${errors} erreur(s)` : ""}.`);
await mongoose.disconnect();
process.exit(errors ? 1 : 0);
