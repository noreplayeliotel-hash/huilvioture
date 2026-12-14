// Données de démonstration « magasin » : magasinier, fournisseurs, emplacements, réceptions, inventaire.
// Idempotent : ne fait rien si des fournisseurs existent déjà.
// Seul : npm run seed:stock   (appelé aussi par npm run seed -- --demo)
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { pathToFileURL } from "url";
import { User, Product, Category, StockMovement, Supplier, Purchase, Inventory, Counter } from "../models/index.js";

const r3 = (n) => Math.round(n * 1000) / 1000;
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const daysAgo = (d, h = 10) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, rnd(0, 59), 0, 0); return x; };

export async function seedStock() {
  if (await Supplier.countDocuments()) { console.log("• Données magasin déjà présentes"); return; }
  const year = new Date().getFullYear();

  const pass = await bcrypt.hash("demo123", 10);
  const mag = (await User.findOne({ email: "nabil@lubriplus.tn" })) ||
    (await User.create({ name: "Nabil Hammami", email: "nabil@lubriplus.tn", phone: "+216 55 555 555", role: "magasinier", zone: "Entrepôt Ben Arous", password: pass }));
  const admin = await User.findOne({ role: "admin" });
  const who = (u) => ({ user: u?._id, userName: u?.name || "Seed", userRole: u?.role });

  // Emplacements : une allée par gamme
  const cats = await Category.find().sort({ order: 1 }).lean();
  const letter = Object.fromEntries(cats.map((c, i) => [String(c._id), String.fromCharCode(65 + i)]));
  const products = await Product.find().sort({ name: 1 });
  const idx = {};
  for (const p of products) {
    if (p.location) continue;
    const L = letter[String(p.category)] || "Z";
    idx[L] = (idx[L] || 0) + 1;
    p.location = `${L}-${String(idx[L]).padStart(2, "0")}`;
    await p.save();
  }

  const suppliers = await Supplier.insertMany([
    { name: "Tunisie Lubrifiants Industrie", contact: "M. Riadh Kammoun", phone: "+216 71 400 100", email: "commandes@tli.example", address: "Zone industrielle", city: "Ben Arous", taxId: "1234567/A/M/000", paymentTerms: "30 jours fin de mois", brands: "Huiles moteur, poids lourds, transmission" },
    { name: "Med Oil Import", contact: "Mme Sonia Ferchichi", phone: "+216 74 220 330", email: "ventes@medoil.example", address: "Route de Gabès km 4", city: "Sfax", taxId: "7654321/B/M/000", paymentTerms: "Comptant à la livraison", brands: "Hydraulique, industrie, agricole" },
    { name: "Chimie Auto Distribution", contact: "M. Walid Dridi", phone: "+216 73 300 900", email: "contact@cad.example", address: "Z.I. Sidi Abdelhamid", city: "Sousse", paymentTerms: "60 jours", brands: "Liquides de refroidissement, frein, AdBlue, lave-glace" },
    { name: "Graisses & Spécialités SA", contact: "M. Hichem Ayari", phone: "+216 72 410 220", city: "Bizerte", paymentTerms: "30 jours", brands: "Graisses lithium, calcium, pâtes techniques" },
  ]);
  const supFor = (p) => {
    const slug = cats.find((c) => String(c._id) === String(p.category))?.slug || "";
    if (["hydraulique", "industrie", "agricole"].includes(slug)) return suppliers[1];
    if (slug === "liquides-techniques") return suppliers[2];
    if (slug === "graisses") return suppliers[3];
    return suppliers[0];
  };

  // Réceptions sur 8 semaines (+ un brouillon en attente)
  let br = 0;
  const groups = {};
  for (const p of products) (groups[supFor(p)._id] ||= { s: supFor(p), items: [] }).items.push(p);
  const plan = [56, 49, 42, 35, 28, 21, 14, 7, 3];
  for (const [k, d] of plan.entries()) {
    const g = Object.values(groups)[k % Object.keys(groups).length];
    const pick = g.items.filter(() => Math.random() < 0.6).slice(0, 6);
    if (!pick.length) pick.push(g.items[0]);
    const items = pick.map((p) => { const qty = p.volume >= 200 ? rnd(2, 6) : p.volume >= 20 ? rnd(10, 30) : rnd(24, 96); const unitCost = r3(p.costPrice * (0.97 + Math.random() * 0.06)); return { product: p._id, productName: p.name, qty, unitCost, total: r3(qty * unitCost) }; });
    const total = r3(items.reduce((s, i) => s + i.total, 0));
    const draft = k === plan.length - 1;
    const paid = draft ? 0 : d > 30 ? total : d > 10 ? r3(total / 2) : 0;
    const date = daysAgo(d, 9);
    const pur = await Purchase.create({
      number: `BR-${year}-${String(++br).padStart(5, "0")}`, supplier: g.s._id, supplierName: g.s.name, invoiceRef: `F${year}-${rnd(1000, 9999)}`, date, items, total,
      amountPaid: paid, paymentStatus: paid >= total ? "paye" : paid > 0 ? "partiel" : "non_paye", status: draft ? "brouillon" : "recue",
      createdBy: mag._id, createdByName: mag.name, ...(draft ? {} : { receivedAt: date, receivedBy: mag._id, receivedByName: mag.name }),
      note: draft ? "Livraison annoncée pour demain matin" : undefined, createdAt: date,
    });
    if (draft) continue;
    for (const it of items) {
      const p = await Product.findByIdAndUpdate(it.product, { $inc: { stock: it.qty } }, { returnDocument: "after" });
      await StockMovement.create({ product: p._id, productName: p.name, type: "reception", qty: it.qty, stockAfter: p.stock, unitCost: it.unitCost, supplier: g.s.name, purchase: pur._id, reason: `Réception ${pur.number} (fact. ${pur.invoiceRef})`, ...who(mag), createdAt: date });
    }
  }
  await Counter.findByIdAndUpdate(`BR-${year}`, { seq: br }, { upsert: true });

  // Quelques pertes / casses
  for (const [d, reason] of [[40, "Bidon percé à la manutention"], [18, "Carton écrasé, 2 flacons fuyants"], [5, "Produit périmé retiré de la vente"]]) {
    const p = products[rnd(0, products.length - 1)];
    const cur = await Product.findById(p._id);
    const qty = Math.min(2, cur.stock);
    if (!qty) continue;
    cur.stock -= qty; await cur.save();
    await StockMovement.create({ product: cur._id, productName: cur.name, type: "perte", qty: -qty, stockAfter: cur.stock, reason, ...who(mag), createdAt: daysAgo(d, 15) });
  }

  // Inventaire validé il y a 30 jours (quelques écarts)
  const all = await Product.find({ active: true }).sort({ location: 1 });
  const invDate = daysAgo(30, 17);
  const lines = all.map((p) => ({ product: p._id, productName: p.name, sku: p.sku, location: p.location, expected: p.stock, counted: p.stock, unitCost: p.costPrice }));
  for (const l of lines.filter(() => Math.random() < 0.15)) l.counted = Math.max(0, l.expected + rnd(-3, 2));
  const inv = await Inventory.create({ number: `INV-${year}-00001`, label: "Inventaire mensuel", status: "validee", lines, createdBy: mag._id, createdByName: mag.name, validatedAt: invDate, validatedBy: admin?._id || mag._id, validatedByName: admin?.name || mag.name, createdAt: invDate });
  for (const l of lines.filter((x) => x.counted !== x.expected)) {
    const p = await Product.findByIdAndUpdate(l.product, { $inc: { stock: l.counted - l.expected } }, { returnDocument: "after" });
    await StockMovement.create({ product: p._id, productName: p.name, type: "inventaire", qty: l.counted - l.expected, stockAfter: p.stock, unitCost: l.unitCost, inventory: inv._id, reason: `Inventaire ${inv.number}`, ...who(admin || mag), createdAt: invDate });
  }
  await Counter.findByIdAndUpdate(`INV-${year}`, { seq: 1 }, { upsert: true });

  console.log(`✓ Magasin : magasinier nabil@lubriplus.tn / demo123, ${suppliers.length} fournisseurs, ${br} bons de réception, 1 inventaire, emplacements`);
}

// Exécution directe
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await seedStock();
  await mongoose.disconnect();
}
