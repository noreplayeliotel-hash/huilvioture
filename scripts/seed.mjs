/**
 * Initialisation de la base.
 *   npm run seed                → crée admin + catégories + produits + paramètres (si absents)
 *   npm run seed -- --demo      → ajoute en plus équipe, clients, 60 jours de ventes de démonstration
 *   npm run seed -- --reset --demo → VIDE les collections de l'application puis recrée tout
 */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  User, Category, Product, Customer, Order, Payment, StockMovement, Expense, Visit, Message, Setting, Counter, Supplier, Purchase, Inventory, Quote, Promo, FollowUp, ActivityLog,
} from "../models/index.js";
import { seedStock } from "./seed-stock.mjs";
import { seedExtra } from "./seed-extra.mjs";
import { seedArabic } from "./seed-ar.mjs";

const args = process.argv.slice(2);
const DEMO = args.includes("--demo");
const RESET = args.includes("--reset");
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI manquant");

const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const r3 = (n) => Math.round(n * 1000) / 1000;
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const CATEGORIES = [
  ["Huiles moteur essence", "huiles-moteur-essence", "#f97c07", "Huiles synthétiques et semi-synthétiques pour moteurs essence."],
  ["Huiles moteur diesel", "huiles-moteur-diesel", "#2563eb", "Protection longue durée pour moteurs diesel récents et anciens."],
  ["Poids lourds", "poids-lourds", "#0f766e", "Lubrifiants haute performance pour camions, bus et engins."],
  ["Moto", "moto", "#dc2626", "Huiles 2T et 4T pour motos et scooters."],
  ["Transmission", "transmission", "#7c3aed", "Huiles de boîte de vitesses, ponts et transmissions automatiques."],
  ["Hydraulique", "hydraulique", "#0891b2", "Huiles hydrauliques HM / HV pour engins et machines."],
  ["Industrie", "industrie", "#475569", "Huiles de compresseur, engrenages et turbines."],
  ["Agricole", "agricole", "#65a30d", "Huiles multifonctionnelles pour tracteurs et matériel agricole."],
  ["Graisses", "graisses", "#ca8a04", "Graisses lithium, calcium et multi-usages."],
  ["Liquides techniques", "liquides-techniques", "#db2777", "Liquides de refroidissement, de frein et lave-glace."],
];

// [nom, cat, viscosité, type, volume, unit, prix, prixPro, prixAchat, stock, specs, usage, featured]
const PRODUCTS = [
  ["Lubri Synth 5W30 C3", "huiles-moteur-essence", "5W30", "Synthétique", 1, "L", 32, 28, 19, 120, "API SP · ACEA C3", "Essence & diesel récents", true],
  ["Lubri Synth 5W30 C3", "huiles-moteur-essence", "5W30", "Synthétique", 4, "L", 115, 102, 70, 80, "API SP · ACEA C3", "Essence & diesel récents", true],
  ["Lubri Synth 5W40", "huiles-moteur-essence", "5W40", "Synthétique", 4, "L", 109, 96, 66, 90, "API SN · ACEA A3/B4", "Essence", false],
  ["Lubri Eco 0W20", "huiles-moteur-essence", "0W20", "Synthétique", 4, "L", 129, 115, 80, 40, "API SP · ILSAC GF-6", "Hybrides & essence", false],
  ["Lubri Semi 10W40", "huiles-moteur-essence", "10W40", "Semi-synthétique", 4, "L", 78, 68, 47, 150, "API SL · ACEA A3", "Essence", true],
  ["Lubri Semi 10W40", "huiles-moteur-essence", "10W40", "Semi-synthétique", 5, "L", 94, 83, 57, 60, "API SL · ACEA A3", "Essence", false],
  ["Lubri Classic 20W50", "huiles-moteur-essence", "20W50", "Minérale", 4, "L", 58, 50, 34, 110, "API SG/CD", "Moteurs anciens", false],
  ["Lubri Diesel 15W40", "huiles-moteur-diesel", "15W40", "Minérale", 5, "L", 79, 69, 48, 140, "API CI-4/SL", "Diesel", true],
  ["Lubri Diesel Synth 5W40", "huiles-moteur-diesel", "5W40", "Synthétique", 5, "L", 132, 118, 81, 55, "ACEA C3 · VW 505.01", "Diesel avec FAP", false],
  ["Lubri Diesel 10W40 Semi", "huiles-moteur-diesel", "10W40", "Semi-synthétique", 5, "L", 96, 85, 58, 70, "API CF · ACEA B4", "Diesel", false],
  ["Lubri Truck 15W40", "poids-lourds", "15W40", "Minérale", 20, "L", 265, 235, 170, 45, "API CK-4 · ACEA E7", "Camions & bus", true],
  ["Lubri Truck 15W40", "poids-lourds", "15W40", "Minérale", 208, "L", 2450, 2190, 1650, 6, "API CK-4 · ACEA E7", "Flottes", false],
  ["Lubri Truck Synth 10W40", "poids-lourds", "10W40", "Synthétique", 20, "L", 349, 312, 228, 25, "ACEA E6 · MB 228.51", "Euro 5/6", false],
  ["Lubri Moto 4T 10W40", "moto", "10W40", "Semi-synthétique", 1, "L", 29, 25, 16, 100, "JASO MA2", "Motos 4 temps", true],
  ["Lubri Moto 2T", "moto", "", "Semi-synthétique", 1, "L", 24, 20, 13, 90, "JASO FD", "Scooters 2 temps", false],
  ["Lubri Gear 80W90", "transmission", "80W90", "Minérale", 2, "L", 42, 36, 24, 75, "API GL-4", "Boîtes manuelles", false],
  ["Lubri Gear 85W140", "transmission", "85W140", "Minérale", 2, "L", 46, 40, 26, 50, "API GL-5", "Ponts", false],
  ["Lubri ATF Dexron III", "transmission", "", "Synthétique", 1, "L", 31, 27, 18, 60, "Dexron III", "Boîtes automatiques", false],
  ["Lubri Hydro HM 46", "hydraulique", "ISO 46", "Minérale", 20, "L", 215, 190, 135, 35, "ISO 11158 HM", "Engins & presses", true],
  ["Lubri Hydro HV 68", "hydraulique", "ISO 68", "Minérale", 20, "L", 239, 212, 152, 20, "ISO 11158 HV", "Engins extérieurs", false],
  ["Lubri Compresseur 100", "industrie", "ISO 100", "Minérale", 20, "L", 255, 226, 160, 12, "DIN 51506 VDL", "Compresseurs", false],
  ["Lubri Engrenages EP 220", "industrie", "ISO 220", "Minérale", 20, "L", 268, 238, 170, 10, "DIN 51517 CLP", "Réducteurs", false],
  ["Lubri Tracto UTTO", "agricole", "10W30", "Semi-synthétique", 20, "L", 289, 256, 182, 18, "STOU · John Deere J20C", "Tracteurs", true],
  ["Lubri Graisse Lithium EP2", "graisses", "NLGI 2", "Graisse", 0.4, "kg", 14, 12, 7, 200, "DIN 51502 KP2K", "Roulements, châssis", false],
  ["Lubri Graisse Lithium EP2", "graisses", "NLGI 2", "Graisse", 5, "kg", 98, 86, 58, 40, "DIN 51502 KP2K", "Ateliers", false],
  ["Lubri Graisse Calcium", "graisses", "NLGI 2", "Graisse", 1, "kg", 19, 16, 10, 80, "Résistante à l'eau", "Agricole, marine", false],
  ["Liquide refroidissement -25°C", "liquides-techniques", "", "Liquide", 5, "L", 39, 33, 21, 130, "G12+", "Tous véhicules", true],
  ["Liquide de frein DOT 4", "liquides-techniques", "", "Liquide", 0.5, "L", 15, 12, 7, 160, "DOT 4", "Freins", false],
  ["Lave-glace été", "liquides-techniques", "", "Liquide", 5, "L", 12, 10, 5, 90, "", "Tous véhicules", false],
  ["AdBlue", "liquides-techniques", "", "Liquide", 10, "L", 35, 30, 19, 70, "ISO 22241", "Diesel SCR", false],
];

const CITIES = ["Tunis", "Ariana", "Ben Arous", "Manouba", "Nabeul", "Sousse", "Monastir", "Sfax", "Bizerte", "Kairouan"];

async function main() {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log("✓ Connecté à MongoDB :", mongoose.connection.name);

  if (RESET) {
    for (const M of [User, Category, Product, Customer, Order, Payment, StockMovement, Expense, Visit, Message, Setting, Counter, Supplier, Purchase, Inventory, Quote, Promo, FollowUp, ActivityLog]) await M.deleteMany({});
    console.log("✓ Collections de l'application vidées");
  }

  if (!(await Setting.findOne({ key: "main" }))) await Setting.create({ key: "main" });

  // Admin
  let admin = await User.findOne({ role: "admin" });
  if (!admin) {
    admin = await User.create({ name: "Administrateur", email: "admin@lubriplus.tn", phone: "+216 20 000 000", role: "admin", password: await bcrypt.hash("admin123", 10) });
    console.log("✓ Admin créé : admin@lubriplus.tn / admin123  (changez ce mot de passe !)");
  }

  // Catégories
  if ((await Category.countDocuments()) === 0) {
    await Category.insertMany(CATEGORIES.map(([name, s, color, description], i) => ({ name, slug: s, color, description, order: i })));
    console.log("✓ Catégories créées");
  }
  const cats = Object.fromEntries((await Category.find().lean()).map((c) => [c.slug, c._id]));

  // Produits
  if ((await Product.countDocuments()) === 0) {
    for (const [name, cat, viscosity, type, volume, unit, price, proPrice, costPrice, stock, specs, usage, featured] of PRODUCTS) {
      const p = await Product.create({
        name: `${name} ${volume}${unit}`, slug: slug(`${name}-${volume}${unit}`), sku: `LP-${slug(viscosity || type).toUpperCase().slice(0, 6)}-${volume}${unit}`.replace(/\./g, ""),
        category: cats[cat], brand: "LubriPlus", viscosity: viscosity || undefined, type, volume, unit, price, proPrice, costPrice, stock: stock + (DEMO ? 400 : 0),
        minStock: Math.max(5, Math.round(stock / 6)), specs, usage, featured,
        description: `${name} — lubrifiant ${type.toLowerCase()} de haute qualité. ${specs ? `Conforme aux normes ${specs}.` : ""} Recommandé pour : ${usage.toLowerCase()}.`,
      });
      await StockMovement.create({ product: p._id, productName: p.name, type: "entree", qty: p.stock, stockAfter: p.stock, reason: "Stock initial", userName: "Seed", createdAt: new Date(Date.now() - 61 * 86400000) });
    }
    console.log(`✓ ${PRODUCTS.length} produits créés`);
  }

  if (!DEMO) {
    console.log("Terminé. (Ajoutez --demo pour générer des données de démonstration)");
    return process.exit(0);
  }

  // Équipe
  const pass = await bcrypt.hash("demo123", 10);
  const ensureUser = async (d) => (await User.findOne({ email: d.email })) || User.create({ ...d, password: pass });
  const com1 = await ensureUser({ name: "Sami Ben Ali", email: "sami@lubriplus.tn", phone: "+216 22 111 111", role: "commercial", zone: "Grand Tunis", commissionRate: 3, monthlyTarget: 25000 });
  const com2 = await ensureUser({ name: "Leila Trabelsi", email: "leila@lubriplus.tn", phone: "+216 22 222 222", role: "commercial", zone: "Sahel / Sfax", commissionRate: 3, monthlyTarget: 20000 });
  const liv1 = await ensureUser({ name: "Karim Jlassi", email: "karim@lubriplus.tn", phone: "+216 55 333 333", role: "livreur", zone: "Tunis", vehicle: "Isuzu D-Max 123 TU 4567" });
  const liv2 = await ensureUser({ name: "Hatem Gharbi", email: "hatem@lubriplus.tn", phone: "+216 55 444 444", role: "livreur", zone: "Sahel", vehicle: "Peugeot Partner 210 TU 8899" });
  console.log("✓ Équipe : sami@ / leila@ (commerciaux), karim@ / hatem@ (livreurs) — mot de passe demo123");

  // Clients
  const CUSTOMERS = [
    ["Garage El Amen", "garage"], ["Station Shell Lac", "station"], ["Auto Service Ariana", "garage"], ["Transport Ben Salah", "entreprise"],
    ["Pièces Auto Sousse", "revendeur"], ["Garage Moderne Sfax", "garage"], ["Ferme Ennour", "agricole"], ["Usine Textile Monastir", "industriel"],
    ["Mohamed Kefi", "particulier"], ["Ines Mabrouk", "particulier"], ["Lavage Express Nabeul", "station"], ["Moto Center Bizerte", "revendeur"],
    ["Taxi Collectif Kairouan", "entreprise"], ["Garage Hedi", "garage"], ["Youssef Chaabane", "particulier"], ["Quincaillerie Ezzahra", "revendeur"],
  ];
  const customers = [];
  for (const [i, [name, type]] of CUSTOMERS.entries()) {
    const phone = `+216 9${i} ${rnd(100, 999)} ${rnd(100, 999)}`;
    const city = CITIES[i % CITIES.length];
    customers.push(
      (await Customer.findOne({ name })) ||
        (await Customer.create({ name, type, phone, city, address: `${rnd(1, 120)} rue ${pick(["de la République", "Habib Bourguiba", "Ibn Khaldoun", "de Marseille", "El Jazira"])}`, commercial: ["Sousse", "Monastir", "Sfax", "Kairouan"].includes(city) ? com2._id : type === "particulier" ? undefined : com1._id, creditLimit: type === "particulier" ? 0 : 3000 }))
    );
  }
  const clientUser = await ensureUser({ name: "Mohamed Kefi", email: "client@lubriplus.tn", phone: customers[8].phone, role: "client", customer: customers[8]._id });
  console.log("✓ 16 clients + compte client : client@lubriplus.tn / demo123", clientUser ? "" : "");

  // Commandes sur 60 jours
  const products = await Product.find().lean();
  const PRO = ["garage", "station", "revendeur", "entreprise", "industriel", "agricole"];
  let seq = (await Counter.findById(`order-${new Date().getFullYear()}`))?.seq || 0;
  const year = new Date().getFullYear();
  let nOrders = 0;
  for (let d = 60; d >= 0; d--) {
    const perDay = d === 0 ? rnd(4, 7) : rnd(3, 9);
    for (let k = 0; k < perDay; k++) {
      const created = new Date();
      created.setDate(created.getDate() - d);
      created.setHours(rnd(8, 18), rnd(0, 59), 0, 0);
      if (created > new Date()) created.setTime(Date.now() - rnd(5, 120) * 60000);
      const c = pick(customers);
      const pro = PRO.includes(c.type);
      const lines = [];
      for (let l = 0; l < rnd(1, pro ? 5 : 3); l++) {
        const p = pick(products);
        if (lines.find((x) => String(x.product) === String(p._id))) continue;
        const qty = pro ? rnd(2, p.volume >= 20 ? 4 : 24) : rnd(1, 3);
        const unitPrice = pro && p.proPrice ? p.proPrice : p.price;
        lines.push({ product: p._id, name: p.name, sku: p.sku, volume: p.volume, qty, unitPrice, costPrice: p.costPrice, total: r3(unitPrice * qty) });
      }
      const subtotal = r3(lines.reduce((s, x) => s + x.total, 0));
      const deliveryFee = subtotal >= 150 ? 0 : 7;
      const discount = pro && subtotal > 1000 ? r3(subtotal * 0.03) : 0;
      const total = r3(subtotal - discount + deliveryFee);
      const source = c.commercial ? pick(["commercial", "commercial", "telephone"]) : pick(["site", "site", "admin", "telephone"]);
      const livreur = ["Sousse", "Monastir", "Sfax", "Kairouan"].includes(c.city) ? liv2 : liv1;
      let status;
      if (d >= 2) status = Math.random() < 0.06 ? "annulee" : Math.random() < 0.03 ? "echec" : "livree";
      else if (d === 1) status = pick(["livree", "livree", "livree", "en_livraison", "confirmee"]);
      else status = pick(["en_attente", "confirmee", "en_preparation", "en_livraison", "livree"]);
      const deliveredAt = status === "livree" ? new Date(Math.min(Date.now(), created.getTime() + rnd(2, 30) * 3600000)) : undefined;
      const paidFull = status === "livree" && Math.random() < (pro ? 0.7 : 0.95);
      const amountPaid = status === "livree" ? (paidFull ? total : r3(total * pick([0, 0.5]))) : 0;
      const method = pick(["especes", "especes", "especes", "cheque", "virement"]);
      seq += 1;
      const history = [{ status: "en_attente", note: "Commande créée", byName: source === "site" ? c.name : "Équipe", at: created }];
      if (status !== "en_attente") history.push({ status: status === "annulee" ? "annulee" : "confirmee", byName: "Administrateur", at: new Date(created.getTime() + 600000) });
      if (deliveredAt) history.push({ status: "livree", byName: livreur.name, at: deliveredAt });
      const order = await Order.create({
        number: `CMD-${year}-${String(seq).padStart(5, "0")}`, customer: c._id, customerName: c.name, customerPhone: c.phone, address: c.address, city: c.city,
        items: lines, subtotal, discount, deliveryFee, total, totalCost: r3(lines.reduce((s, x) => s + x.costPrice * x.qty, 0)),
        status, paymentStatus: amountPaid >= total ? "paye" : amountPaid > 0 ? "partiel" : "non_paye", paymentMethod: method, amountPaid, source,
        commercial: source === "commercial" ? c.commercial : undefined, livreur: status === "en_attente" ? undefined : livreur._id,
        createdBy: admin._id, deliveredAt, history, createdAt: created, updatedAt: created,
      });
      if (status !== "annulee")
        for (const l of lines) {
          const up = await Product.findByIdAndUpdate(l.product, { $inc: { stock: -l.qty } }, { returnDocument: "after" });
          await StockMovement.create({ product: l.product, productName: l.name, type: "sortie", qty: -l.qty, stockAfter: up.stock, order: order._id, reason: `Commande ${order.number}`, userName: source === "site" ? "Site web" : admin.name, createdAt: created });
        }
      if (amountPaid > 0)
        await Payment.create({ order: order._id, orderNumber: order.number, customer: c._id, customerName: c.name, amount: amountPaid, method, collectedBy: livreur._id, collectedByName: livreur.name, date: deliveredAt });
      nOrders++;
    }
    // Dépenses quotidiennes
    const day = new Date(); day.setDate(day.getDate() - d); day.setHours(12, 0, 0, 0);
    await Expense.create({ category: "carburant", label: "Carburant tournées", amount: rnd(60, 140), date: day, userName: "Seed" });
    if (day.getDate() === 1) {
      await Expense.create({ category: "loyer", label: "Loyer entrepôt", amount: 2200, date: day, userName: "Seed" });
      await Expense.create({ category: "salaire", label: "Salaires équipe", amount: 9800, date: day, userName: "Seed" });
    }
    if (d % 7 === 0) await Visit.create({ commercial: com1._id, commercialName: com1.name, customer: pick(customers)._id, customerName: pick(customers).name, date: day, outcome: pick(["commande", "interesse", "relance"]), notes: "Présentation de la gamme synthétique." });
  }
  await Counter.findByIdAndUpdate(`order-${year}`, { seq }, { upsert: true });
  await Message.create({ name: "Garage Atlas", phone: "+216 98 765 432", subject: "Devenir revendeur / partenaire", message: "Bonjour, nous souhaitons ouvrir un compte professionnel pour notre garage à La Marsa." });
  console.log(`✓ ${nOrders} commandes de démonstration sur 60 jours`);
  await seedStock();
  await seedExtra();
  await seedArabic();
  console.log("Terminé.");
  process.exit(0);
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
