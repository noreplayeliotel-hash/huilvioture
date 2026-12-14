import Link from "next/link";
import { notFound } from "next/navigation";
import PageBanner from "@/components/site/PageBanner";
import { ARTICLES, articleOf } from "@/lib/articles";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata({ params }) {
  const [{ slug }, t] = await Promise.all([params, getT()]);
  const a = ARTICLES.find((x) => x.slug === slug);
  return { title: a ? articleOf(a, t.lang).title : t.l("Conseil", "نصيحة") };
}

export default async function Page({ params }) {
  const [{ slug }, t] = await Promise.all([params, getT()]);
  const found = ARTICLES.find((x) => x.slug === slug);
  if (!found) notFound();
  const a = articleOf(found, t.lang);
  return (
    <div>
      <PageBanner title={a.title} image={a.image} crumbs={[["/conseils", t.l("Conseils", "نصائح")], [null, a.title.slice(0, 40)]]} />
      <article className="mx-auto max-w-3xl px-4 py-14">
        <p className="text-sm text-ink-700/60">{t.l("Publié le", "نُشر في")} {t.date(a.date)}</p>
        <p className="mt-6 text-lg font-semibold leading-relaxed text-ink-900">{a.excerpt}</p>
        {a.body.map((p, i) => <p key={i} className="mt-5 leading-relaxed text-ink-700">{p}</p>)}
        <div className="mt-12 flex flex-wrap gap-3 border-t border-ink-100 pt-8">
          <Link href="/produits" className="btn-primary px-6 py-3 uppercase tracking-wide">{t.l("Voir les produits", "تصفّح المنتجات")}</Link>
          <Link href="/conseils" className="btn-ghost px-6 py-3 uppercase tracking-wide">{t.l("Tous les conseils", "كلّ النصائح")}</Link>
        </div>
      </article>
    </div>
  );
}
