import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Documents internes imprimables : réservés à l'administration et au magasin
export default async function Layout({ children }) {
  const session = await getSession();
  if (!session || !["admin", "magasinier"].includes(session.role)) redirect("/equipe");
  return <div className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">{children}</div>;
}
