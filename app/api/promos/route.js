import { collection } from "@/lib/crud";
import { Promo } from "@/models";
const FIELDS = ["code", "label", "type", "value", "minAmount", "maxDiscount", "startsAt", "endsAt", "maxUses", "channel", "active"];
const h = collection(Promo, { roles: ["admin"], search: ["code", "label"], sort: { createdAt: -1 }, filters: ["active"], fields: FIELDS });
export const { GET, POST } = h;
