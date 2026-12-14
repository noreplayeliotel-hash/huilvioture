import { ActivityLog } from "@/models";

const ENTITIES = {
  orders: "Commande", products: "Produit", categories: "Catégorie", customers: "Client", users: "Utilisateur",
  quotes: "Devis", purchases: "Réception fournisseur", inventories: "Inventaire", stock: "Stock", suppliers: "Fournisseur",
  payments: "Encaissement", expenses: "Dépense", visits: "Visite", messages: "Message", settings: "Paramètres",
  promos: "Code promo", followups: "Relance", upload: "Image", account: "Compte client", contact: "Message",
};
const SKIP = ["/api/alerts", "/api/search", "/api/promos/check", "/api/files"];
const VERB = { POST: "Création", PUT: "Modification", PATCH: "Modification", DELETE: "Suppression" };
const DETAIL_KEYS = ["status", "action", "prepare", "type"];

/** Enregistre une action de l'API (appelé par route() pour tout ce qui n'est pas une lecture) */
export async function logRequest({ req, session, res, peek, params }) {
  const url = new URL(req.url);
  const path = url.pathname;
  if (req.method === "GET" || SKIP.some((s) => path.startsWith(s))) return;
  let json = {};
  try { json = await res.clone().json(); } catch {}
  let input = {};
  try { input = peek ? await peek.json() : {}; } catch {}
  const seg = path.split("/")[2];
  let label;
  let action = { POST: "create", DELETE: "delete" }[req.method] || "update";
  if (path === "/api/auth/login") { label = "Connexion"; action = "login"; }
  else if (path === "/api/auth/logout") { label = "Déconnexion"; action = "logout"; }
  else if (path.startsWith("/api/auth")) label = path.includes("register") ? "Inscription client" : "Modification du profil";
  else {
    label = `${VERB[req.method] || req.method} · ${ENTITIES[seg] || seg}`;
    const det = DETAIL_KEYS.filter((k) => typeof input[k] === "string").map((k) => `${k} : ${input[k]}`);
    if (det.length) label += ` (${det.join(", ")})`;
  }
  const item = json.item || {};
  const actor = session || (json.user ? { id: json.user.id, name: json.user.name, role: json.user.role } : null);
  await ActivityLog.create({
    user: actor?.id,
    userName: actor?.name || "Visiteur du site",
    userRole: actor?.role || "public",
    action,
    label,
    entity: ENTITIES[seg] || seg,
    ref: item.number || item.name || item.code || json.number || (params?.id ? `#${String(params.id).slice(-6)}` : undefined),
    method: req.method,
    path,
    status: res.status,
    ip: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local",
  });
}

export async function logEvent(data) {
  try { await ActivityLog.create(data); } catch {}
}
