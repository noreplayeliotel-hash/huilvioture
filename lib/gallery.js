import { Product, Category } from "@/models";
import { ensureOnCloudinary, destroyImage } from "@/lib/cloudinary";

export const MAX_IMAGES = 10;

/** Galerie d'images des produits et des gammes. Liste des images (galerie, ou ancienne image unique) */
export const imagesOf = (p) => (p?.images?.length ? p.images : p?.image ? [p.image] : []);

/** Ajoute `images` aux documents renvoyés par l'API (compatibilité avec les fiches à image unique) */
export const withImages = (p) => (p ? { ...p, images: imagesOf(p) } : p);

/**
 * Prépare image/images d'une création ou modification :
 * chaque image est copiée sur Cloudinary si besoin, image = première de la galerie.
 */
export async function prepareImages(d, kind = "produits") {
  if (!("images" in d) && !("image" in d)) return d;
  const list = "images" in d ? (Array.isArray(d.images) ? d.images : []) : d.image ? [d.image] : [];
  const urls = [...new Set(list.filter((u) => typeof u === "string" && u.trim()).map((u) => u.trim()))].slice(0, MAX_IMAGES);
  const stored = await Promise.all(urls.map((u) => ensureOnCloudinary(u, kind)));
  d.images = [...new Set(stored.filter(Boolean))];
  if (d.images.length) d.image = d.images[0];
  else {
    delete d.image;
    delete d.images;
    d.$unset = { image: 1, images: 1 };
  }
  return d;
}

/** Supprime de Cloudinary les images retirées, si plus aucun produit ni aucune gamme ne les utilise */
export async function dropRemoved(before, after) {
  const keep = new Set(imagesOf(after));
  for (const url of imagesOf(before)) {
    if (keep.has(url)) continue;
    const used = (await Product.exists({ $or: [{ image: url }, { images: url }] })) || (await Category.exists({ $or: [{ image: url }, { images: url }] }));
    if (!used) await destroyImage(url);
  }
}
