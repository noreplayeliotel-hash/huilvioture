import { NextResponse } from "next/server";
import { verifyToken, SESSION_COOKIE } from "@/lib/auth";

// Espaces protégés : l'équipe se connecte sur /equipe, les clients sur /connexion
const AREAS = [
  { prefix: "/admin", roles: ["admin"], login: "/equipe" },
  { prefix: "/commercial", roles: ["commercial", "admin"], login: "/equipe" },
  { prefix: "/livreur", roles: ["livreur", "admin"], login: "/equipe" },
  { prefix: "/magasin", roles: ["magasinier", "admin"], login: "/equipe" },
  { prefix: "/compte", roles: ["client"], login: "/connexion" },
];
const HOME = { admin: "/admin", commercial: "/commercial", livreur: "/livreur", magasinier: "/magasin", client: "/compte" };

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const session = await verifyToken(request.cookies.get(SESSION_COOKIE)?.value);

  // Déjà connecté : on renvoie vers son espace
  if ((pathname === "/equipe" || pathname === "/connexion") && session && HOME[session.role]) {
    const staffPage = pathname === "/equipe";
    const isClient = session.role === "client";
    if (staffPage !== isClient) return NextResponse.redirect(new URL(HOME[session.role], request.url));
    return NextResponse.next();
  }

  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();
  if (!session) {
    const url = new URL(area.login, request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (!area.roles.includes(session.role)) return NextResponse.redirect(new URL(HOME[session.role] || "/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/commercial/:path*", "/livreur/:path*", "/magasin/:path*", "/compte/:path*", "/equipe", "/connexion"],
};
