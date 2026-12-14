import { NextResponse } from "next/server";
import { connectDB } from "./db";
import { getSession } from "./auth";
import { logRequest } from "./activity";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const ok = (data, status = 200) => NextResponse.json(data, { status });
export const fail = (status, message) => {
  throw new ApiError(status, message);
};

/**
 * Enveloppe un handler de route : connexion DB, session, contrôle des rôles, erreurs JSON.
 * roles: tableau de rôles autorisés, ou null pour public.
 */
export function route(fn, { roles = null } = {}) {
  return async (req, ctx) => {
    try {
      await connectDB();
      const session = await getSession();
      if (roles) {
        if (!session) fail(401, "Non authentifié");
        if (!roles.includes(session.role)) fail(403, "Accès refusé");
      }
      const params = ctx?.params ? await ctx.params : {};
      const peek = req.method !== "GET" ? req.clone() : null;
      const res = await fn({ req, session, params, query: Object.fromEntries(new URL(req.url).searchParams) });
      // Journal d'activité : qui a fait quoi (n'empêche jamais la réponse)
      if (peek && res?.status < 400) await logRequest({ req, session, res, peek, params }).catch(() => {});
      return res;
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e?.code === 11000) return NextResponse.json({ error: "Valeur déjà utilisée (doublon)" }, { status: 409 });
      if (e?.name === "ValidationError" || e?.name === "CastError")
        return NextResponse.json({ error: e.message }, { status: 400 });
      console.error(e);
      return NextResponse.json({ error: "Erreur serveur : " + (e?.message || "inconnue") }, { status: 500 });
    }
  };
}

export async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k] === "" ? undefined : obj[k];
  return out;
}

/** Bornes d'une journée (heure locale serveur) à partir de "YYYY-MM-DD" */
export function dayRange(dateStr) {
  const d = dateStr ? new Date(dateStr + "T00:00:00") : new Date();
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export function periodRange(from, to) {
  const start = from ? new Date(from + "T00:00:00") : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const endBase = to ? new Date(to + "T00:00:00") : new Date();
  const end = new Date(endBase.getFullYear(), endBase.getMonth(), endBase.getDate() + 1);
  return { start, end };
}

export function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
