import { item } from "@/lib/crud";
import { Promo } from "@/models";
const h = item(Promo, { roles: ["admin"], fields: ["code", "label", "type", "value", "minAmount", "maxDiscount", "startsAt", "endsAt", "maxUses", "channel", "active"] });
export const { GET, PUT, DELETE } = h;
