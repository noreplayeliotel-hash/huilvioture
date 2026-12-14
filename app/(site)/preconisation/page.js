import PageBanner from "@/components/site/PageBanner";
import OilFinder from "@/components/site/OilFinder";
import { IMG } from "@/lib/images";
import { getT } from "@/lib/i18n-server";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Choisir votre lubrifiant", "اختر زيت محرّكك") }; }

export default async function Page() {
  const t = await getT();
  return (
    <div>
      <PageBanner title={t.l("Choisir votre lubrifiant", "اختر زيت محرّكك")} subtitle={t.l("Indiquez votre type de véhicule et la viscosité préconisée dans votre carnet d'entretien.", "اختر نوع عربتك واللزوجة الموصى بها في دفتر الصيانة.")} image={IMG.pouring} crumbs={[[null, t.l("Choisir son lubrifiant", "اختر زيتك")]]} />
      <div className="mx-auto max-w-4xl px-4 py-14"><OilFinder /></div>
    </div>
  );
}
