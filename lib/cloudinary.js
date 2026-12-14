import { readFile } from "fs/promises";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

// Dossiers autorisés sur Cloudinary
export const FOLDERS = { produits: "lubriplus/produits", categories: "lubriplus/categories", uploads: "lubriplus/uploads" };
const TRANSFORM = { produits: "f_auto,q_auto,w_800", categories: "f_auto,q_auto,w_1600", uploads: "f_auto,q_auto" };

export const cloudinaryEnabled = () => !!process.env.CLOUDINARY_URL;
const cfg = () => cloudinary.config({ secure: true }); // lit CLOUDINARY_URL

const deliver = (res, kind) => res.secure_url.replace("/image/upload/", `/image/upload/${TRANSFORM[kind] || TRANSFORM.uploads}/`);
const isCloudinary = (url) => /^https:\/\/res\.cloudinary\.com\//.test(url || "");

/** Envoie un fichier (Buffer) sur Cloudinary, renvoie { url, publicId } */
export function uploadBuffer(buffer, kind = "uploads") {
  cfg();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: FOLDERS[kind] || FOLDERS.uploads, resource_type: "image" }, (err, res) =>
        err ? reject(err) : resolve({ url: deliver(res, kind), publicId: res.public_id })
      )
      .end(buffer);
  });
}

/**
 * Garantit qu'une image enregistrée en base est sur Cloudinary :
 * URL externe (http…) ou fichier local (/api/files/…) -> copiée sur Cloudinary.
 * Les URL Cloudinary et les valeurs vides sont renvoyées telles quelles.
 */
export async function ensureOnCloudinary(url, kind) {
  if (!url || !cloudinaryEnabled() || isCloudinary(url)) return url || null;
  cfg();
  const folder = FOLDERS[kind] || FOLDERS.uploads;
  if (url.startsWith("/api/files/")) {
    const name = path.basename(url);
    const buf = await readFile(path.join(process.cwd(), "uploads", name));
    return (await uploadBuffer(buf, kind)).url;
  }
  if (!/^https?:\/\//i.test(url)) return url;
  const res = await cloudinary.uploader.upload(url, { folder, resource_type: "image" });
  return deliver(res, kind);
}

/** public_id d'une image Cloudinary de l'application (dossier lubriplus/), sinon null */
export function publicIdOf(url) {
  if (!isCloudinary(url)) return null;
  const m = url.match(/\/image\/upload\/(?:[^/]*\/)*?(?:v\d+\/)?(lubriplus\/[^?#]+?)(?:\.[a-z0-9]+)?(?:[?#].*)?$/i);
  return m ? m[1] : null;
}

/** Supprime l'image de Cloudinary si elle appartient à l'application (erreurs ignorées) */
export async function destroyImage(url) {
  const id = publicIdOf(url);
  if (!id || !cloudinaryEnabled()) return;
  try {
    cfg();
    await cloudinary.uploader.destroy(id, { invalidate: true });
  } catch (e) {
    console.error("[Cloudinary] suppression impossible", id, e.message);
  }
}
