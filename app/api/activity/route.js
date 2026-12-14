import { route, ok, escapeRegex } from "@/lib/api";
import { ActivityLog } from "@/models";

// Journal d'activité (admin) : filtres par personne, action, période, texte
export const GET = route(async ({ query }) => {
  const q = {};
  if (query.user) q.userName = query.user;
  if (query.role) q.userRole = query.role;
  if (query.action) q.action = query.action;
  if (query.entity) q.entity = query.entity;
  if (query.from || query.to) {
    q.createdAt = {};
    if (query.from) q.createdAt.$gte = new Date(query.from + "T00:00:00");
    if (query.to) q.createdAt.$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
  }
  if (query.q) {
    const r = { $regex: escapeRegex(query.q), $options: "i" };
    q.$or = [{ label: r }, { ref: r }, { userName: r }];
  }
  const since = new Date(new Date().setHours(0, 0, 0, 0));
  const [items, users, entities, today, failed] = await Promise.all([
    ActivityLog.find(q).sort({ createdAt: -1 }).limit(Math.min(Number(query.limit) || 500, 3000)).lean(),
    ActivityLog.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } }, { $group: { _id: { n: "$userName", r: "$userRole" }, actions: { $sum: 1 }, last: { $max: "$createdAt" } } }, { $sort: { actions: -1 } }, { $limit: 30 }]),
    ActivityLog.distinct("entity"),
    ActivityLog.countDocuments({ createdAt: { $gte: since } }),
    ActivityLog.countDocuments({ action: "login_failed", createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } }),
  ]);
  const activeToday = await ActivityLog.distinct("userName", { createdAt: { $gte: since }, userRole: { $nin: ["public", "inconnu", "client"] } });
  return ok({
    items,
    users: users.map((u) => ({ name: u._id.n, role: u._id.r, actions: u.actions, last: u.last })),
    entities: entities.filter(Boolean).sort(),
    summary: { today, failed, activeToday: activeToday.length },
  });
}, { roles: ["admin"] });
