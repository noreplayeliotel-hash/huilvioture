import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Shell from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function Layout({ children }) {
  const session = await getSession();
  if (!session) redirect("/equipe");
  return (
    <Shell user={session} area="admin" accent="bg-brand-500">
      {children}
    </Shell>
  );
}
