import mongoose from "mongoose";

const { Schema } = mongoose;
const ObjectId = Schema.Types.ObjectId;

function model(name, schema) {
  // en dev, on recompile le modèle à chaque rechargement pour prendre en compte les changements de schéma
  if (process.env.NODE_ENV === "development" && mongoose.models[name]) mongoose.deleteModel(name);
  return mongoose.models[name] || mongoose.model(name, schema);
}

/* ---------- Utilisateurs (admin, commercial, livreur, client) ---------- */
const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "commercial", "livreur", "magasinier", "client"], default: "client" },
    active: { type: Boolean, default: true },
    zone: String, // zone / ville couverte (commercial, livreur)
    vehicle: String, // livreur
    commissionRate: { type: Number, default: 0 }, // % commercial
    monthlyTarget: { type: Number, default: 0 }, // objectif CA mensuel (commercial)
    customer: { type: ObjectId, ref: "Customer" }, // fiche client liée (role client)
    lastLogin: Date,
  },
  { timestamps: true }
);

/* ---------- Catégories ---------- */
const CategorySchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    nameAr: String, // traduction arabe (site public)
    descriptionAr: String,
    icon: String,
    image: String, // image principale (= images[0])
    images: { type: [String], default: undefined }, // galerie (Cloudinary)
    color: { type: String, default: "#e4581c" },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---------- Produits ---------- */
const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    sku: { type: String, trim: true },
    category: { type: ObjectId, ref: "Category" },
    brand: String,
    viscosity: String, // ex 5W30
    type: String, // Synthétique, Semi-synthétique, Minérale
    volume: Number, // en litres
    unit: { type: String, default: "L" },
    price: { type: Number, required: true }, // prix de vente TTC
    proPrice: Number, // prix professionnels (garages, revendeurs)
    costPrice: { type: Number, default: 0 }, // prix d'achat
    stock: { type: Number, default: 0 },
    minStock: { type: Number, default: 10 },
    location: String, // emplacement en entrepôt (allée / rayon)
    image: String, // image principale (= images[0])
    images: { type: [String], default: undefined }, // galerie (Cloudinary)
    description: String,
    specs: String, // normes : API SN, ACEA C3...
    usage: String, // essence, diesel, poids lourds...
    descriptionAr: String, // traductions arabes (site public)
    usageAr: String,
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
ProductSchema.index({ name: "text", brand: "text", viscosity: "text", sku: "text" });

/* ---------- Clients ---------- */
const CustomerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    company: String,
    type: { type: String, default: "particulier" },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    address: String,
    city: String,
    taxId: String, // matricule fiscal
    commercial: { type: ObjectId, ref: "User" },
    creditLimit: { type: Number, default: 0 },
    notes: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---------- Commandes ---------- */
const OrderItemSchema = new Schema(
  {
    product: { type: ObjectId, ref: "Product" },
    name: String,
    sku: String,
    volume: Number,
    qty: { type: Number, required: true, min: 1 },
    unitPrice: Number,
    costPrice: Number,
    total: Number,
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    number: { type: String, unique: true },
    customer: { type: ObjectId, ref: "Customer" },
    customerName: String,
    customerPhone: String,
    customerEmail: String,
    address: String,
    city: String,
    items: [OrderItemSchema],
    subtotal: Number,
    discount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    total: Number,
    totalCost: Number,
    status: { type: String, default: "en_attente" },
    paymentStatus: { type: String, default: "non_paye" },
    paymentMethod: { type: String, default: "especes" },
    amountPaid: { type: Number, default: 0 },
    source: { type: String, default: "site" },
    commercial: { type: ObjectId, ref: "User" },
    livreur: { type: ObjectId, ref: "User" },
    createdBy: { type: ObjectId, ref: "User" },
    deliveryDate: Date, // date souhaitée / planifiée
    deliveredAt: Date,
    preparedAt: Date, // commande préparée (prête à partir)
    preparedBy: { type: ObjectId, ref: "User" },
    preparedByName: String,
    promoCode: String, // code promo appliqué
    quote: { type: ObjectId, ref: "Quote" }, // devis d'origine
    notes: String,
    deliveryNote: String,
    history: [
      {
        status: String,
        note: String,
        by: { type: ObjectId, ref: "User" },
        byName: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ status: 1, livreur: 1 });

/* ---------- Paiements / encaissements ---------- */
const PaymentSchema = new Schema(
  {
    order: { type: ObjectId, ref: "Order" },
    orderNumber: String,
    customer: { type: ObjectId, ref: "Customer" },
    customerName: String,
    amount: { type: Number, required: true },
    method: { type: String, default: "especes" },
    reference: String, // n° chèque / virement
    collectedBy: { type: ObjectId, ref: "User" },
    collectedByName: String,
    date: { type: Date, default: Date.now },
    notes: String,
  },
  { timestamps: true }
);

/* ---------- Mouvements de stock ---------- */
const StockMovementSchema = new Schema(
  {
    product: { type: ObjectId, ref: "Product", required: true },
    productName: String,
    type: { type: String, enum: ["entree", "sortie", "retour", "ajustement", "perte", "reception", "inventaire"] },
    qty: Number, // signé : + entrée, - sortie
    stockAfter: Number,
    unitCost: Number,
    supplier: String,
    reason: String,
    order: { type: ObjectId, ref: "Order" },
    purchase: { type: ObjectId, ref: "Purchase" },
    inventory: { type: ObjectId, ref: "Inventory" },
    user: { type: ObjectId, ref: "User" },
    userName: String,
    userRole: String,
  },
  { timestamps: true }
);
StockMovementSchema.index({ createdAt: -1 });
StockMovementSchema.index({ product: 1, createdAt: -1 });

/* ---------- Fournisseurs ---------- */
const SupplierSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    contact: String,
    phone: String,
    email: String,
    address: String,
    city: String,
    taxId: String, // matricule fiscal
    paymentTerms: String, // ex : 30 jours fin de mois
    brands: String, // marques / gammes fournies
    notes: String,
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---------- Réceptions fournisseurs (bons de réception) ---------- */
const PurchaseSchema = new Schema(
  {
    number: { type: String, unique: true },
    supplier: { type: ObjectId, ref: "Supplier" },
    supplierName: String,
    invoiceRef: String, // n° facture / BL fournisseur
    date: { type: Date, default: Date.now },
    items: [
      {
        product: { type: ObjectId, ref: "Product", required: true },
        productName: String,
        qty: { type: Number, required: true },
        unitCost: { type: Number, default: 0 },
        total: Number,
      },
    ],
    total: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    paymentStatus: { type: String, default: "non_paye" },
    status: { type: String, enum: ["brouillon", "recue", "annulee"], default: "brouillon" },
    note: String,
    createdBy: { type: ObjectId, ref: "User" },
    createdByName: String,
    receivedAt: Date,
    receivedBy: { type: ObjectId, ref: "User" },
    receivedByName: String,
  },
  { timestamps: true }
);

/* ---------- Inventaires physiques ---------- */
const InventorySchema = new Schema(
  {
    number: { type: String, unique: true },
    label: String,
    category: { type: ObjectId, ref: "Category" },
    status: { type: String, enum: ["en_cours", "validee", "annulee"], default: "en_cours" },
    lines: [
      {
        product: { type: ObjectId, ref: "Product", required: true },
        productName: String,
        sku: String,
        location: String,
        expected: Number, // stock théorique à l'ouverture
        counted: Number, // stock compté (vide = pas encore compté)
        unitCost: Number,
      },
    ],
    note: String,
    createdBy: { type: ObjectId, ref: "User" },
    createdByName: String,
    validatedAt: Date,
    validatedBy: { type: ObjectId, ref: "User" },
    validatedByName: String,
  },
  { timestamps: true }
);

/* ---------- Dépenses ---------- */
const ExpenseSchema = new Schema(
  {
    category: { type: String, default: "autre" },
    label: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    user: { type: ObjectId, ref: "User" },
    userName: String,
    notes: String,
  },
  { timestamps: true }
);

/* ---------- Visites commerciales ---------- */
const VisitSchema = new Schema(
  {
    commercial: { type: ObjectId, ref: "User" },
    commercialName: String,
    customer: { type: ObjectId, ref: "Customer" },
    customerName: String,
    date: { type: Date, default: Date.now },
    outcome: { type: String, default: "interesse" },
    notes: String,
    nextVisit: Date,
  },
  { timestamps: true }
);

/* ---------- Messages de contact / demandes de devis ---------- */
const MessageSchema = new Schema(
  {
    name: String,
    email: String,
    phone: String,
    subject: String,
    message: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------- Paramètres ---------- */
const SettingSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    companyName: { type: String, default: "LubriPlus" },
    slogan: { type: String, default: "Lubrifiants & huiles moteur de qualité" },
    phone: { type: String, default: "+216 70 000 000" },
    email: { type: String, default: "contact@lubriplus.tn" },
    address: { type: String, default: "Zone industrielle, Tunis" },
    currency: { type: String, default: "DT" },
    taxRate: { type: Number, default: 19 },
    deliveryFee: { type: Number, default: 7 },
    freeDeliveryFrom: { type: Number, default: 150 },
    openingHours: { type: String, default: "Lun - Sam : 8h00 - 18h00" },
    addressAr: { type: String, default: "المنطقة الصناعية، تونس" }, // site en arabe
    openingHoursAr: { type: String, default: "من الإثنين إلى السبت: 8:00 - 18:00" },
  },
  { timestamps: true }
);

/* ---------- Devis ---------- */
const QuoteSchema = new Schema(
  {
    number: { type: String, unique: true },
    customer: { type: ObjectId, ref: "Customer" },
    customerName: String,
    customerPhone: String,
    customerEmail: String,
    address: String,
    city: String,
    items: [OrderItemSchema],
    subtotal: Number,
    discount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    total: Number,
    totalCost: Number,
    validUntil: Date,
    status: { type: String, default: "brouillon" }, // brouillon, envoye, accepte, refuse, converti
    conditions: String, // conditions commerciales imprimées
    notes: String,
    refuseReason: String,
    commercial: { type: ObjectId, ref: "User" },
    createdBy: { type: ObjectId, ref: "User" },
    createdByName: String,
    order: { type: ObjectId, ref: "Order" },
    orderNumber: String,
    convertedAt: Date,
    history: [{ status: String, note: String, byName: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);
QuoteSchema.index({ createdAt: -1 });

/* ---------- Codes promo ---------- */
const PromoSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    label: String,
    type: { type: String, enum: ["percent", "fixed"], default: "percent" },
    value: { type: Number, required: true },
    minAmount: { type: Number, default: 0 },
    maxDiscount: Number, // plafond de remise pour les pourcentages
    startsAt: Date,
    endsAt: Date,
    maxUses: Number,
    uses: { type: Number, default: 0 },
    channel: { type: String, default: "tous" }, // tous, site, equipe
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* ---------- Relances de recouvrement ---------- */
const FollowUpSchema = new Schema(
  {
    customer: { type: ObjectId, ref: "Customer", required: true },
    customerName: String,
    channel: { type: String, default: "appel" }, // appel, visite, sms, whatsapp, email, courrier
    result: { type: String, default: "promesse" }, // promesse, injoignable, refus, paye, autre
    note: String,
    promiseDate: Date,
    promiseAmount: Number,
    done: { type: Boolean, default: false },
    by: { type: ObjectId, ref: "User" },
    byName: String,
  },
  { timestamps: true }
);
FollowUpSchema.index({ customer: 1, createdAt: -1 });

/* ---------- Journal d'activité (qui a fait quoi) ---------- */
const ActivityLogSchema = new Schema(
  {
    user: { type: ObjectId, ref: "User" },
    userName: String,
    userRole: String,
    action: String, // create, update, delete, login, login_failed…
    label: String, // texte lisible
    entity: String, // commande, produit, devis…
    ref: String, // numéro / nom de l'objet
    method: String,
    path: String,
    status: Number,
    ip: String,
  },
  { timestamps: true }
);
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 }); // conservé 1 an

/* ---------- Compteurs (numéros de commande) ---------- */
const CounterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });

export const User = model("User", UserSchema);
export const Category = model("Category", CategorySchema);
export const Product = model("Product", ProductSchema);
export const Customer = model("Customer", CustomerSchema);
export const Order = model("Order", OrderSchema);
export const Payment = model("Payment", PaymentSchema);
export const StockMovement = model("StockMovement", StockMovementSchema);
export const Expense = model("Expense", ExpenseSchema);
export const Visit = model("Visit", VisitSchema);
export const Message = model("Message", MessageSchema);
export const Setting = model("Setting", SettingSchema);
export const Counter = model("Counter", CounterSchema);
export const Supplier = model("Supplier", SupplierSchema);
export const Purchase = model("Purchase", PurchaseSchema);
export const Inventory = model("Inventory", InventorySchema);
export const Quote = model("Quote", QuoteSchema);
export const Promo = model("Promo", PromoSchema);
export const FollowUp = model("FollowUp", FollowUpSchema);
export const ActivityLog = model("ActivityLog", ActivityLogSchema);

export async function nextOrderNumber() {
  const d = new Date();
  const key = `order-${d.getFullYear()}`;
  const c = await Counter.findByIdAndUpdate(key, { $inc: { seq: 1 } }, { returnDocument: "after", upsert: true });
  return `CMD-${d.getFullYear()}-${String(c.seq).padStart(5, "0")}`;
}

/** Numéro séquentiel par année : nextNumber("BR") -> BR-2026-00001 */
export async function nextNumber(prefix) {
  const d = new Date();
  const c = await Counter.findByIdAndUpdate(`${prefix}-${d.getFullYear()}`, { $inc: { seq: 1 } }, { returnDocument: "after", upsert: true });
  return `${prefix}-${d.getFullYear()}-${String(c.seq).padStart(5, "0")}`;
}

export async function getSettings() {
  let s = await Setting.findOne({ key: "main" }).lean();
  if (!s) s = (await Setting.create({ key: "main" })).toObject();
  return s;
}
