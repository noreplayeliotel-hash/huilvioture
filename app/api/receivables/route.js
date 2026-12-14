import { route, ok } from "@/lib/api";
import { receivables } from "@/lib/receivables";

export const GET = route(async ({ session }) => ok(await receivables(session)), { roles: ["admin", "commercial"] });
