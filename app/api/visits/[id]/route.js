import { item } from "@/lib/crud";
import { Visit } from "@/models";
const h = item(Visit, {
  roles: ["admin", "commercial"],
  fields: ["date", "outcome", "notes", "nextVisit"],
  canAccess: (doc, s) => s.role === "admin" || String(doc.commercial) === s.id,
});
export const { GET, PUT, DELETE } = h;
