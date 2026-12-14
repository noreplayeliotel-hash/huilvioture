import { item } from "@/lib/crud";
import { Message } from "@/models";
const h = item(Message, { roles: ["admin"], fields: ["read"] });
export const { GET, PUT, DELETE } = h;
