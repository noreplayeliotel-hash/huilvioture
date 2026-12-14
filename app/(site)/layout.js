import { CartProvider } from "@/components/site/Cart";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { LangProvider } from "@/components/account/Lang";
import { loadSettings } from "@/lib/server-data";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }) {
  const [settings, session, lang] = await Promise.all([loadSettings(), getSession(), getLang()]);
  return (
    <LangProvider initial={lang}>
      <CartProvider>
        <Header settings={settings} session={session ? { role: session.role, name: session.name } : null} />
        <main>{children}</main>
        <Footer settings={settings} />
      </CartProvider>
    </LangProvider>
  );
}
