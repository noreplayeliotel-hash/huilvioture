import Link from "next/link";
import { getT } from "@/lib/i18n-server";
export default async function NotFound() {
  const t = await getT();
  return <div className="py-24 text-center"><p className="text-6xl font-bold text-brand-500">404</p><p className="mt-2 text-lg">{t.l("Page introuvable", "الصفحة غير موجودة")}</p><Link href="/" className="btn-primary mt-6">{t.l("Retour à l'accueil", "العودة إلى الرئيسية")}</Link></div>;
}
