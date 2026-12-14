// Constantes partagées client / serveur

export const ROLES = {
  admin: "Administrateur",
  commercial: "Commercial",
  livreur: "Livreur",
  magasinier: "Magasinier (stock)",
  client: "Client",
};

export const STAFF_ROLES = ["admin", "commercial", "livreur", "magasinier"];

export const ROLE_HOME = {
  admin: "/admin",
  commercial: "/commercial",
  livreur: "/livreur",
  magasinier: "/magasin",
  client: "/compte",
};

export const ORDER_STATUS = {
  en_attente: { label: "En attente", color: "bg-amber-100 text-amber-800" },
  confirmee: { label: "Confirmée", color: "bg-blue-100 text-blue-800" },
  en_preparation: { label: "En préparation", color: "bg-indigo-100 text-indigo-800" },
  en_livraison: { label: "En livraison", color: "bg-purple-100 text-purple-800" },
  livree: { label: "Livrée", color: "bg-green-100 text-green-800" },
  echec: { label: "Échec livraison", color: "bg-orange-100 text-orange-800" },
  annulee: { label: "Annulée", color: "bg-red-100 text-red-800" },
};

export const PAYMENT_STATUS = {
  non_paye: { label: "Non payé", color: "bg-red-100 text-red-700" },
  partiel: { label: "Partiel", color: "bg-amber-100 text-amber-800" },
  paye: { label: "Payé", color: "bg-green-100 text-green-800" },
};

export const PAYMENT_METHODS = {
  especes: "Espèces",
  cheque: "Chèque",
  virement: "Virement",
  carte: "Carte bancaire",
  traite: "Traite",
  credit: "À crédit",
};

export const CUSTOMER_TYPES = {
  particulier: "Particulier",
  garage: "Garage / Mécanicien",
  station: "Station-service",
  revendeur: "Revendeur",
  entreprise: "Entreprise / Flotte",
  industriel: "Industriel",
  agricole: "Agricole",
};

export const ORDER_SOURCES = {
  site: "Site web",
  commercial: "Commercial",
  admin: "Back-office",
  telephone: "Téléphone",
};

export const EXPENSE_CATEGORIES = {
  carburant: "Carburant",
  salaire: "Salaires",
  loyer: "Loyer",
  transport: "Transport / Livraison",
  achat: "Achat marchandise",
  entretien: "Entretien véhicules",
  marketing: "Marketing",
  factures: "Électricité / Eau / Internet",
  autre: "Autre",
};

export const VISIT_OUTCOMES = {
  commande: "Commande passée",
  interesse: "Intéressé",
  relance: "À relancer",
  refus: "Pas intéressé",
  recouvrement: "Recouvrement",
};

export const STOCK_TYPES = {
  entree: "Entrée (approvisionnement)",
  sortie: "Sortie (vente)",
  retour: "Retour",
  ajustement: "Ajustement inventaire",
  perte: "Perte / Casse",
  reception: "Réception fournisseur",
  inventaire: "Inventaire",
};

export const PURCHASE_STATUS = {
  brouillon: { label: "Brouillon", color: "bg-slate-100 text-slate-700" },
  recue: { label: "Reçue en stock", color: "bg-green-100 text-green-800" },
  annulee: { label: "Annulée", color: "bg-red-100 text-red-700" },
};

export const INVENTORY_STATUS = {
  en_cours: { label: "En cours de comptage", color: "bg-amber-100 text-amber-800" },
  validee: { label: "Validé", color: "bg-green-100 text-green-800" },
  annulee: { label: "Annulé", color: "bg-red-100 text-red-700" },
};

export const CITIES = [
  "Tunis", "Ariana", "Ben Arous", "Manouba", "Nabeul", "Zaghouan", "Bizerte", "Béja",
  "Jendouba", "Le Kef", "Siliana", "Sousse", "Monastir", "Mahdia", "Sfax", "Kairouan",
  "Kasserine", "Sidi Bouzid", "Gabès", "Médenine", "Tataouine", "Gafsa", "Tozeur", "Kébili",
];

export const QUOTE_STATUS = {
  brouillon: { label: "Brouillon", color: "bg-slate-100 text-slate-700" },
  envoye: { label: "Envoyé au client", color: "bg-blue-100 text-blue-800" },
  accepte: { label: "Accepté", color: "bg-green-100 text-green-800" },
  refuse: { label: "Refusé", color: "bg-red-100 text-red-700" },
  converti: { label: "Converti en commande", color: "bg-purple-100 text-purple-800" },
  expire: { label: "Expiré", color: "bg-amber-100 text-amber-800" },
};

export const FOLLOWUP_CHANNELS = { appel: "Appel", visite: "Visite", whatsapp: "WhatsApp", sms: "SMS", email: "Email", courrier: "Courrier / mise en demeure" };
export const FOLLOWUP_RESULTS = {
  promesse: "Promesse de paiement",
  paye: "A payé",
  injoignable: "Injoignable",
  refus: "Refus / litige",
  autre: "Autre",
};

export const PROMO_TYPES = { percent: "Pourcentage (%)", fixed: "Montant fixe (DT)" };
export const PROMO_CHANNELS = { tous: "Site + équipe", site: "Site web uniquement", equipe: "Équipe uniquement" };

/** Statut effectif d'un devis (un devis envoyé dont la date est passée est expiré) */
export function quoteStatus(q) {
  if (["brouillon", "envoye"].includes(q?.status) && q.validUntil && new Date(q.validUntil) < new Date(new Date().toDateString())) return "expire";
  return q?.status;
}
