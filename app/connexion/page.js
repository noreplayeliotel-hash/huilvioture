import { cookies } from "next/headers";
import ClientAuth from "@/components/account/ClientAuth";
import { loadSettings } from "@/lib/server-data";
import { LANG_COOKIE } from "@/lib/i18n";

export const metadata = { title: "Connexion espace client" };
export default async function Page({ searchParams }) {
  const [{ next }, jar, s] = await Promise.all([searchParams, cookies(), loadSettings()]);
  return <ClientAuth mode="login" next={next} lang={jar.get(LANG_COOKIE)?.value} phone={s.phone} />;
}
