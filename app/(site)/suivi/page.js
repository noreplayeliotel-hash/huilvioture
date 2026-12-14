import Tracking from "@/components/site/Tracking";
import { getT } from "@/lib/i18n-server";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Suivre ma commande", "تتبّع طلبي") }; }
export default async function Page({ searchParams }) {
  const { n, t } = await searchParams;
  return <Tracking initialNumber={n || ""} initialPhone={t || ""} />;
}
