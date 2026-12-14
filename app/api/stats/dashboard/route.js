import { route, ok, dayRange } from "@/lib/api";
import { salesReport, globalIndicators } from "@/lib/stats";
import { Order, User } from "@/models";
import { orderScope } from "@/lib/orders";

export const GET = route(async ({ session }) => {
  const today = dayRange();
  const yStart = new Date(today.start); yStart.setDate(yStart.getDate() - 1);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const last30 = new Date(today.start); last30.setDate(last30.getDate() - 29);

  const [t, y, m, pm, d30, indicators, recent, me] = await Promise.all([
    salesReport(today, session),
    salesReport({ start: yStart, end: today.start }, session),
    salesReport({ start: monthStart, end: today.end }, session),
    salesReport({ start: prevMonthStart, end: monthStart }, session),
    salesReport({ start: last30, end: today.end }, session),
    globalIndicators(session),
    Order.find(await orderScope(session)).sort({ createdAt: -1 }).limit(8).populate("livreur", "name").lean(),
    User.findById(session.id).lean(),
  ]);
  return ok({
    today: t.summary, yesterday: y.summary, month: m.summary, prevMonth: pm.summary,
    todayDetail: { byLivreur: t.byLivreur, byPaymentMethod: t.byPaymentMethod, byProduct: t.byProduct.slice(0, 5) },
    series: d30.series, monthDetail: { byProduct: m.byProduct.slice(0, 8), byCommercial: m.byCommercial, byCategory: m.byCategory, byCity: m.byCity.slice(0, 8) },
    indicators, recent,
    me: { name: me?.name, commissionRate: me?.commissionRate || 0, monthlyTarget: me?.monthlyTarget || 0 },
  });
}, { roles: ["admin", "commercial", "livreur"] });
