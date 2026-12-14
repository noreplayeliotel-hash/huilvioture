import { route, ok, body, escapeRegex } from "@/lib/api";
import { Quote } from "@/models";
import { quoteScope, createQuote } from "@/lib/quotes";
import { quoteStatus } from "@/lib/constants";

export const GET = route(async ({ session, query }) => {
  const q = await quoteScope(session);
  if (query.customer) q.customer = query.customer;
  if (session.role === "admin" && query.commercial) q.commercial = query.commercial;
  if (query.q) {
    const r = { $regex: escapeRegex(query.q), $options: "i" };
    q.$or = [{ number: r }, { customerName: r }, { customerPhone: r }];
  }
  const items = (await Quote.find(q).populate("commercial", "name").sort({ createdAt: -1 }).limit(1000).lean())
    .map((x) => ({ ...x, status: quoteStatus(x) }));
  const by = (st) => items.filter((x) => x.status === st);
  const sum = (arr) => arr.reduce((s, x) => s + x.total, 0);
  const decided = items.filter((x) => ["accepte", "converti", "refuse"].includes(x.status));
  const won = items.filter((x) => ["accepte", "converti"].includes(x.status));
  return ok({
    items,
    summary: {
      open: by("envoye").length,
      openValue: sum(by("envoye")) + sum(by("brouillon")),
      won: won.length,
      wonValue: sum(won),
      conversion: decided.length ? (won.length / decided.length) * 100 : null,
      expired: by("expire").length,
    },
  });
}, { roles: ["admin", "commercial", "client"] });

export const POST = route(async ({ req, session }) => {
  const q = await createQuote(await body(req), session);
  return ok({ item: q }, 201);
}, { roles: ["admin", "commercial"] });
