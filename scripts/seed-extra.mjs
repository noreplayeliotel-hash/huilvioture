// Données de démonstration : devis, codes promo, relances de recouvrement. Idempotent.
// Seul : npm run seed:extra   (appelé aussi par npm run seed)
import mongoose from "mongoose";
import { pathToFileURL } from "url";
import { User, Customer, Product, Quote, Promo, FollowUp, Order, Counter } from "../models/index.js";

const r3 = (n) => Math.round(n * 1000) / 1000;
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const daysAgo = (d) => new Date(Date.now() - d * 86400000);

export async function seedExtra() {
  if (await Quote.countDocuments()) { console.log("• Devis / promos déjà présents"); return; }
  const year = new Date().getFullYear();

  await Promo.insertMany([
    { code: "BIENVENUE10", label: "10 % sur la première commande web", type: "percent", value: 10, maxDiscount: 30, minAmount: 50, channel: "site", uses: 14 },
    { code: "GARAGE50", label: "50 DT dès 600 DT (garages)", type: "fixed", value: 50, minAmount: 600, channel: "tous", uses: 6, maxUses: 100 },
    { code: "HIVER2026", label: "Campagne antigel", type: "percent", value: 8, minAmount: 100, channel: "tous", startsAt: daysAgo(40), endsAt: daysAgo(5), uses: 31 },
  ]);

  const commerciaux = await User.find({ role: "commercial" }).lean();
  const admin = await User.findOne({ role: "admin" }).lean();
  const products = await Product.find({ active: true }).lean();
  const statuses = ["brouillon", "envoye", "envoye", "envoye", "accepte", "refuse", "converti", "converti", "envoye"];
  let n = 0;
  for (const com of commerciaux) {
    const custs = await Customer.find({ commercial: com._id }).lean();
    if (!custs.length) continue;
    for (let k = 0; k < 6; k++) {
      const c = pick(custs);
      const status = pick(statuses);
      const created = daysAgo(rnd(1, 40));
      const items = [];
      for (let l = 0; l < rnd(2, 5); l++) {
        const p = pick(products);
        if (items.find((x) => String(x.product) === String(p._id))) continue;
        const qty = p.volume >= 20 ? rnd(4, 20) : rnd(24, 120);
        const unitPrice = r3((p.proPrice || p.price) * (1 - rnd(0, 6) / 100));
        items.push({ product: p._id, name: p.name, sku: p.sku, volume: p.volume, qty, unitPrice, costPrice: p.costPrice, total: r3(qty * unitPrice) });
      }
      const subtotal = r3(items.reduce((s, i) => s + i.total, 0));
      const discount = subtotal > 3000 ? r3(subtotal * 0.02) : 0;
      const q = {
        number: `DEV-${year}-${String(++n).padStart(5, "0")}`,
        customer: c._id, customerName: c.name, customerPhone: c.phone, customerEmail: c.email, address: c.address, city: c.city,
        items, subtotal, discount, deliveryFee: 0, total: r3(subtotal - discount), totalCost: r3(items.reduce((s, i) => s + i.costPrice * i.qty, 0)),
        validUntil: new Date(created.getTime() + 15 * 86400000), status,
        conditions: "Prix TTC en dinars. Livraison sous 48 h après confirmation. Paiement à 30 jours pour les comptes professionnels.",
        commercial: com._id, createdBy: com._id, createdByName: com.name, createdAt: created,
        history: [{ status: "brouillon", note: "Devis créé", byName: com.name, at: created }],
      };
      if (status !== "brouillon") q.history.push({ status: "envoye", byName: com.name, at: created });
      if (["accepte", "refuse", "converti"].includes(status)) q.history.push({ status, byName: com.name, at: new Date(created.getTime() + 2 * 86400000), note: status === "refuse" ? "Prix concurrent plus bas" : undefined });
      if (status === "refuse") q.refuseReason = "Prix concurrent plus bas";
      if (status === "converti") {
        const o = await Order.findOne({ customer: c._id, createdAt: { $gte: created } }).sort({ createdAt: 1 }).lean();
        if (o) Object.assign(q, { order: o._id, orderNumber: o.number, convertedAt: o.createdAt });
        else q.status = "accepte";
      }
      await Quote.create(q);
    }
  }
  await Counter.findByIdAndUpdate(`DEV-${year}`, { seq: n }, { upsert: true });

  // Relances sur les clients qui doivent de l'argent
  const debtors = await Order.aggregate([
    { $match: { status: "livree", $expr: { $gt: [{ $subtract: ["$total", "$amountPaid"] }, 0.001] } } },
    { $group: { _id: "$customer", name: { $first: "$customerName" }, debt: { $sum: { $subtract: ["$total", "$amountPaid"] } } } },
    { $sort: { debt: -1 } }, { $limit: 8 },
  ]);
  let f = 0;
  for (const [i, d] of debtors.entries()) {
    const c = await Customer.findById(d._id).lean();
    const by = commerciaux.find((u) => String(u._id) === String(c?.commercial)) || admin;
    await FollowUp.create({ customer: d._id, customerName: d.name, channel: "appel", result: i % 3 === 2 ? "injoignable" : "promesse", note: i % 3 === 2 ? "Messagerie, rappeler demain" : "Le gérant confirme le règlement par chèque", promiseDate: i % 3 === 2 ? undefined : daysAgo(i < 3 ? 1 : -5), promiseAmount: i % 3 === 2 ? undefined : Math.round(d.debt / 2), by: by._id, byName: by.name, createdAt: daysAgo(rnd(3, 10)) });
    f++;
  }
  console.log(`✓ Ventes : ${n} devis, 3 codes promo, ${f} relances`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await seedExtra();
  await mongoose.disconnect();
}
