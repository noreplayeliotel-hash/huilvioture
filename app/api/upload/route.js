import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { route, ok, fail } from "@/lib/api";
import { cloudinaryEnabled, uploadBuffer, FOLDERS } from "@/lib/cloudinary";

const ALLOWED = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

// POST multipart : file (image), folder (produits | categories | uploads)
export const POST = route(async ({ req }) => {
  const form = await req.formData();
  const file = form.get("file");
  const kind = FOLDERS[form.get("folder")] ? form.get("folder") : "uploads";
  if (!file || typeof file === "string") fail(400, "Aucun fichier");
  const ext = ALLOWED[file.type];
  if (!ext) fail(400, "Format accepté : JPG, PNG, WEBP, GIF, AVIF");
  if (file.size > 10 * 1024 * 1024) fail(400, "Image trop lourde (10 Mo max)");
  const buffer = Buffer.from(await file.arrayBuffer());

  if (cloudinaryEnabled()) {
    try {
      const r = await uploadBuffer(buffer, kind);
      return ok({ ...r, storage: "cloudinary" }, 201);
    } catch (e) {
      fail(502, "Envoi Cloudinary impossible : " + (e.message || "erreur inconnue"));
    }
  }

  // Sans Cloudinary : stockage local dans /uploads
  const dir = path.join(process.cwd(), "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await writeFile(path.join(dir, name), buffer);
  return ok({ url: `/api/files/${name}`, storage: "local" }, 201);
}, { roles: ["admin"] });
