import AccountPage from "@/components/account/AccountPage";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() { const t = await getT(); return { title: t.l("Mon espace client", "فضاء العميل") }; }
export default function Page() {
  return <AccountPage />;
}
