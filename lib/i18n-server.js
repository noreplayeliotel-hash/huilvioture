import { cookies } from "next/headers";
import { LANG_COOKIE, makeT } from "./i18n";

// Langue du site public, lue dans le cookie (composants serveur)
export async function getLang() {
  const jar = await cookies();
  return jar.get(LANG_COOKIE)?.value === "ar" ? "ar" : "fr";
}
export async function getT() {
  return makeT(await getLang());
}
