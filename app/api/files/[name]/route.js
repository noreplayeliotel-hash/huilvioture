import { readFile } from "fs/promises";
import path from "path";

const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

export async function GET(req, { params }) {
  const { name } = await params;
  if (!/^[\w-]+\.(jpg|png|webp|gif)$/.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await readFile(path.join(process.cwd(), "uploads", name));
    return new Response(buf, { headers: { "Content-Type": TYPES[name.split(".").pop()], "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
