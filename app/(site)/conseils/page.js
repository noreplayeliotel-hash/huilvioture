import Link from "next/link";
import PageBanner from "@/components/site/PageBanner";
import { ARTICLES, articleOf } from "@/lib/articles";
import { IMG } from "@/lib/images";
import { getT } from "@/lib/i18n-server";
export async function generateMetadata() { const t = await getT(); return { title: t.l("Conseils & actualités", "نصائح وأخبار") }; }

export default async function Page() {
  const t = await getT();
  return (
    <div>
      <PageBanner title={t.l("Conseils & actualités", "نصائح وأخبار")} subtitle={t.l("Infos techniques et bonnes pratiques d'entretien.", "معلومات تقنية وممارسات جيّدة للصيانة.")} image={IMG.engine} crumbs={[[null, t.l("Conseils", "نصائح")]]} />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-16 md:grid-cols-3">
        {ARTICLES.map((x) => articleOf(x, t.lang)).map((a) => (
          <Link key={a.slug} href={`/conseils/${a.slug}`} className="group border border-ink-100 bg-white">
            <div className="aspect-[16/10] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </div>
            <div className="p-6">
              <p className="text-xs text-ink-700/60">{t.date(a.date)}</p>
              <h2 className="mt-2 font-display text-xl font-bold uppercase leading-tight text-ink-900 group-hover:text-brand-500">{a.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-700">{a.excerpt}</p>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-brand-500">{t.l("Lire l'article →", "اقرأ المقال ←")}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
