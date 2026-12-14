// Séries jour par jour pour les mini-courbes, calculées côté navigateur
const key = (d) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Africa/Tunis" });

/** rows -> [{ date, v }] sur les `days` derniers jours (ou entre from et to) */
export function dailyTrend(rows, { date = (r) => r.createdAt, value = () => 1, days = 30, from, to } = {}) {
  const end = to ? new Date(to + "T12:00:00") : new Date();
  const start = from ? new Date(from + "T12:00:00") : new Date(end.getTime() - (days - 1) * 86400000);
  const map = {};
  const span = Math.min(400, Math.round((end - start) / 86400000));
  for (let i = 0; i <= span; i++) map[key(new Date(start.getTime() + i * 86400000))] = 0;
  for (const r of rows || []) {
    const d = date(r);
    if (!d) continue;
    const k = key(d);
    if (k in map) map[k] += Number(value(r)) || 0;
  }
  return Object.entries(map).map(([date, v]) => ({ date, v }));
}

/** série de l'API ([{date, ...}]) -> [{ date, v }] */
export const pick = (series, f) => (series || []).map((d) => ({ date: d.date, v: typeof f === "function" ? f(d) : d[f] || 0 }));

/** rows -> [{ date: "AAAA-MM", v }] sur les `months` derniers mois */
export function monthlyTrend(rows, { date = (r) => r.createdAt, value = () => 1, months = 12 } = {}) {
  const now = new Date();
  const map = {};
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    map[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`] = 0;
  }
  for (const r of rows || []) {
    const d = date(r);
    if (!d) continue;
    const k = key(d).slice(0, 7);
    if (k in map) map[k] += Number(value(r)) || 0;
  }
  return Object.entries(map).map(([date, v]) => ({ date, v }));
}
