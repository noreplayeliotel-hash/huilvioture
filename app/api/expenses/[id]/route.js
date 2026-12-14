import { item } from "@/lib/crud";
import { Expense } from "@/models";
const h = item(Expense, { roles: ["admin"], fields: ["category", "label", "amount", "date", "notes"] });
export const { GET, PUT, DELETE } = h;
