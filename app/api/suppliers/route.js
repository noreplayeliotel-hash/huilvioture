import { collection } from "@/lib/crud";
import { Supplier } from "@/models";
const h = collection(Supplier, {
  roles: ["admin", "magasinier"],
  search: ["name", "contact", "phone", "city", "brands"],
  sort: { name: 1 },
  filters: ["active"],
  fields: ["name", "contact", "phone", "email", "address", "city", "taxId", "paymentTerms", "brands", "notes", "active"],
});
export const { GET, POST } = h;
