import { Order, Product, Customer, Payment, StockMovement, User, nextOrderNumber, getSettings } from "@/models";
import { fail } from "./api";
import { evaluatePromo, consumePromo } from "./promos";

const PRO_TYPES = ["garage", "station", "revendeur", "entreprise", "industriel", "agricole"];
const round3 = (n) => Math.round(Number(n || 0) * 1000) / 1000;

async function moveStock(product, qty, type, { order, session, reason }) {
  const updated = await Product.findByIdAndUpdate(product._id, { $inc: { stock: qty } }, { returnDocument: "after" });
  await StockMovement.create({
    product: product._id,
    productName: product.name,
    type,
    qty,
    stockAfter: updated?.stock,
    order: order?._id,
    reason,
    user: session?.id,
    userName: session?.name,
    userRole: session?.role,
  });
}

/** Retrouve (ou crée) la fiche client d'une commande / d'un devis */
export async function resolveCustomer(data, session) {
  let customer = null;
  if (data.customer) customer = await Customer.findById(data.customer);
  if (!customer && session?.role === "client") {
    const u = await User.findById(session.id);
    if (u?.customer) customer = await Customer.findById(u.customer);
  }
  if (!customer && data.customerPhone) {
    customer = await Customer.findOne({ phone: data.customerPhone.trim() });
    if (!customer) {
      if (!data.customerName) fail(400, "Nom du client requis");
      customer = await Customer.create({
        name: data.customerName,
        phone: data.customerPhone.trim(),
        email: data.customerEmail,
        address: data.address,
        city: data.city,
        type: data.customerType || "particulier",
        commercial: session?.role === "commercial" ? session.id : undefined,
      });
    }
  }
  if (!customer) fail(400, "Client requis (nom et téléphone)");
  return customer;
}

/**
 * Crée une commande. data = { items:[{product, qty, unitPrice?}], customer?, customerName, customerPhone,
 * customerEmail, address, city, notes, discount, deliveryFee, paymentMethod, deliveryDate, livreur, commercial, amountPaid }
 */
export async function createOrder(data, session, source = "site") {
  if (!Array.isArray(data.items) || data.items.length === 0) fail(400, "La commande est vide");
  const isStaff = session && ["admin", "commercial"].includes(session.role);

  const customer = await resolveCustomer(data, session);

  const pro = PRO_TYPES.includes(customer.type);

  // Lignes
  const items = [];
  for (const line of data.items) {
    const qty = Math.max(1, parseInt(line.qty, 10) || 1);
    const p = await Product.findById(line.product);
    if (!p || !p.active) fail(400, "Produit introuvable ou indisponible");
    if (p.stock < qty) fail(400, `Stock insuffisant pour « ${p.name} » (disponible : ${p.stock})`);
    let unitPrice = pro && p.proPrice ? p.proPrice : p.price;
    if (isStaff && line.unitPrice !== undefined && line.unitPrice !== "" && !isNaN(Number(line.unitPrice))) {
      unitPrice = Number(line.unitPrice);
    }
    items.push({
      product: p._id,
      name: p.name,
      sku: p.sku,
      volume: p.volume,
      qty,
      unitPrice: round3(unitPrice),
      costPrice: p.costPrice || 0,
      total: round3(unitPrice * qty),
      _doc: p,
    });
  }

  const settings = await getSettings();
  const subtotal = round3(items.reduce((s, i) => s + i.total, 0));
  let promo = null;
  let promoDiscount = 0;
  if (data.promoCode) ({ promo, discount: promoDiscount } = await evaluatePromo(data.promoCode, subtotal, isStaff ? "equipe" : "site"));
  const discount = round3((isStaff ? Number(data.discount || 0) : 0) + promoDiscount);
  let deliveryFee;
  if (isStaff && data.deliveryFee !== undefined && data.deliveryFee !== "") deliveryFee = round3(data.deliveryFee);
  else deliveryFee = subtotal >= (settings.freeDeliveryFrom || Infinity) ? 0 : settings.deliveryFee || 0;
  const total = round3(Math.max(0, subtotal - discount + deliveryFee));
  const totalCost = round3(items.reduce((s, i) => s + i.costPrice * i.qty, 0));

  const commercial =
    session?.role === "commercial" ? session.id : data.commercial || customer.commercial || undefined;

  if (promo) await consumePromo(promo);
  const order = await Order.create({
    number: await nextOrderNumber(),
    promoCode: promo?.code,
    quote: data.quote || undefined,
    customer: customer._id,
    customerName: data.customerName || customer.name,
    customerPhone: data.customerPhone || customer.phone,
    customerEmail: data.customerEmail || customer.email,
    address: data.address || customer.address,
    city: data.city || customer.city,
    items: items.map(({ _doc, ...i }) => i),
    subtotal,
    discount,
    deliveryFee,
    total,
    totalCost,
    status: isStaff ? "confirmee" : "en_attente",
    paymentMethod: data.paymentMethod || "especes",
    source: session?.role === "commercial" ? "commercial" : session?.role === "admin" ? data.source || "admin" : "site",
    commercial,
    livreur: session?.role === "admin" && data.livreur ? data.livreur : undefined,
    createdBy: session?.id,
    deliveryDate: data.deliveryDate || undefined,
    notes: data.notes,
    history: [
      {
        status: isStaff ? "confirmee" : "en_attente",
        note: `Commande créée (${source})`,
        by: session?.id,
        byName: session?.name || data.customerName || "Client web",
      },
    ],
  });

  // Réservation du stock
  for (const i of items) await moveStock(i._doc, -i.qty, "sortie", { order, session, reason: `Commande ${order.number}` });

  if (isStaff && Number(data.amountPaid) > 0) {
    await addPayment(order, { amount: data.amountPaid, method: data.paymentMethod }, session);
  }
  return Order.findById(order._id);
}

export async function addPayment(order, { amount, method, reference, notes }, session) {
  amount = round3(amount);
  if (!(amount > 0)) fail(400, "Montant invalide");
  const remaining = round3(order.total - (order.amountPaid || 0));
  if (amount > remaining + 0.001) fail(400, `Le montant dépasse le reste à payer (${remaining})`);
  await Payment.create({
    order: order._id,
    orderNumber: order.number,
    customer: order.customer,
    customerName: order.customerName,
    amount,
    method: method || "especes",
    reference,
    notes,
    collectedBy: session?.id,
    collectedByName: session?.name,
  });
  order.amountPaid = round3((order.amountPaid || 0) + amount);
  order.paymentStatus = order.amountPaid >= order.total - 0.001 ? "paye" : order.amountPaid > 0 ? "partiel" : "non_paye";
  if (method && method !== "credit") order.paymentMethod = method;
  await order.save();
  return order;
}

const LIVREUR_ALLOWED = ["en_livraison", "livree", "echec"];

export async function changeStatus(order, status, session, note) {
  if (!status || status === order.status) return order;
  const role = session.role;
  if (role === "livreur") {
    if (String(order.livreur) !== session.id) fail(403, "Cette livraison ne vous est pas assignée");
    if (!LIVREUR_ALLOWED.includes(status)) fail(403, "Action non autorisée");
  }
  if (role === "commercial") {
    if (!["confirmee", "annulee"].includes(status)) fail(403, "Action non autorisée");
    if (!["en_attente", "confirmee"].includes(order.status)) fail(400, "Commande déjà en traitement");
  }
  if (role === "magasinier") {
    if (status !== "en_preparation") fail(403, "Action non autorisée");
    if (order.status !== "confirmee") fail(400, "Seules les commandes confirmées peuvent être préparées");
  }
  if (order.status === "annulee") fail(400, "Commande annulée : statut verrouillé");
  if (order.status === "livree" && role !== "admin") fail(400, "Commande déjà livrée");

  // Annulation → remise en stock
  if (status === "annulee") {
    for (const i of order.items) {
      const p = await Product.findById(i.product);
      if (p) await moveStock(p, i.qty, "retour", { order, session, reason: `Annulation ${order.number}` });
    }
  }
  order.status = status;
  if (status === "livree") order.deliveredAt = new Date();
  order.history.push({ status, note, by: session.id, byName: session.name });
  await order.save();
  return order;
}

export async function orderScope(session) {
  if (session.role === "commercial") return { commercial: session.id };
  if (session.role === "livreur") return { livreur: session.id };
  if (session.role === "client") {
    const u = await User.findById(session.id).lean();
    return { customer: u?.customer || null };
  }
  return {};
}

