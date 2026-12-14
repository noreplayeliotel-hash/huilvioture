import { route, ok, body } from "@/lib/api";
import { Setting, getSettings } from "@/models";

export const GET = route(async () => ok({ item: await getSettings() }));

export const PUT = route(async ({ req }) => {
  const d = await body(req);
  delete d._id; delete d.key;
  const item = await Setting.findOneAndUpdate({ key: "main" }, d, { returnDocument: "after", upsert: true });
  return ok({ item });
}, { roles: ["admin"] });
