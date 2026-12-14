import { route, ok, periodRange } from "@/lib/api";
import { salesReport } from "@/lib/stats";

export const GET = route(async ({ session, query }) => {
  const range = periodRange(query.from, query.to);
  return ok(await salesReport(range, session, query));
}, { roles: ["admin", "commercial", "livreur"] });
