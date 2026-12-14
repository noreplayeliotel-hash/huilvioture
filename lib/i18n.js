// Traductions de l'espace client : français / arabe (العربية, affichage de droite à gauche)
import { ORDER_STATUS, PAYMENT_STATUS, QUOTE_STATUS, CUSTOMER_TYPES } from "./constants";

export const LANGS = { fr: "Français", ar: "العربية" };
export const LANG_COOKIE = "lp_lang";

const D = {
  fr: {
    clientSpace: "Espace client", login: "Se connecter", loginTitle: "Connexion", loginSub: "Suivez vos commandes, devis et factures en un seul endroit.",
    email: "Email", password: "Mot de passe", noAccount: "Pas encore client ?", createAccount: "Créer un compte", haveAccount: "Déjà inscrit ?",
    staffQ: "Vous faites partie de l'équipe ?", staffSpace: "Espace équipe", backSite: "Retour au site", secure: "Connexion sécurisée",
    forgot: "Mot de passe oublié ? Appelez-nous au", heroText: "Huiles moteur, lubrifiants et fluides techniques livrés partout en Tunisie.",
    b1: "Commande en ligne", b1d: "Tout le catalogue, livré chez vous", b2: "Suivi de livraison", b2d: "Le statut de chaque commande en direct",
    b3: "Devis & factures", b3d: "Acceptez vos devis, imprimez vos factures", b4: "Tarifs professionnels", b4d: "Garages, stations, revendeurs, flottes",
    registerTitle: "Créer mon compte", registerSub: "Commandez plus vite et suivez vos livraisons.", fullName: "Nom complet", phone: "Téléphone",
    youAre: "Vous êtes", company: "Société", city: "Gouvernorat", address: "Adresse", pwMin: "Mot de passe (6 caractères min.)", register: "Créer mon compte",
    hello: "Bonjour", clientSince: "client depuis", reorderLast: "Recommander ma dernière commande", logout: "Déconnexion",
    kOrders: "Commandes", kInProgress: "en cours", kYear: "Achats cette année", kTotal: "au total", kDue: "Reste à payer", kDueSub: "sur commandes livrées",
    kQuotes: "Devis à valider", kQuotesSub: "en attente de votre réponse",
    tabFav: "Mes produits habituels", tabOrders: "Mes commandes", tabQuotes: "Mes devis", tabInfo: "Mes informations",
    favEmpty: "Vos produits commandés apparaîtront ici pour les racheter en un clic.", seeCatalog: "Voir le catalogue",
    orderedTimes: "Commandé {n} fois", lastBuy: "dernier achat", buyAgain: "Racheter", unavailable: "Indisponible",
    added: "Ajouté au panier", addedN: "{n} produit(s) ajouté(s) au panier", productUnavailable: "Produit indisponible pour le moment",
    num: "N°", date: "Date", status: "Statut", total: "Total", paid: "Payé", payment: "Paiement", invoice: "Facture", noOrders: "Aucune commande pour le moment.",
    all: "Toutes", inProgress: "En cours", delivered: "Livrées", qty: "Qté", product: "Produit", unitPrice: "P.U.", subtotal: "Sous-total", discount: "Remise",
    delivery: "Livraison", free: "Offerte", deliveryAddress: "Adresse de livraison", tracking: "Suivi de la commande", remaining: "Reste à payer", close: "Fermer",
    validUntil: "Valable jusqu'au", amount: "Montant", toValidate: "À valider", accept: "Accepter le devis", refuse: "Refuser",
    refuseWhy: "Pourquoi refusez-vous ce devis ? (facultatif)", acceptedMsg: "Merci ! Votre commercial va vous contacter.", refusedMsg: "Devis refusé",
    noQuotes: "Aucun devis. Besoin d'un prix pour un gros volume ?", askQuote: "Demandez un devis", print: "Imprimer", yourContact: "Votre commercial", quote: "Devis",
    infoTitle: "Coordonnées & adresse de livraison", taxId: "Matricule fiscal (facultatif)", companyOpt: "Société (facultatif)", save: "Enregistrer",
    saved: "Informations enregistrées", usedByDriver: "utilisé par le livreur", prefilled: "pré-rempli à chaque commande", pwTitle: "Mot de passe",
    currentPw: "Mot de passe actuel", newPw: "Nouveau mot de passe", confirm: "Confirmer", changePw: "Changer le mot de passe", pwChanged: "Mot de passe modifié",
    pwMismatch: "Les deux mots de passe ne correspondent pas", loading: "Chargement…", language: "Langue",
  },
  ar: {
    clientSpace: "فضاء العميل", login: "دخول", loginTitle: "تسجيل الدخول", loginSub: "تابع طلباتك وعروض الأسعار وفواتيرك في مكان واحد.",
    email: "البريد الإلكتروني", password: "كلمة المرور", noAccount: "لست عميلاً بعد؟", createAccount: "إنشاء حساب", haveAccount: "لديك حساب؟",
    staffQ: "أنت من فريق العمل؟", staffSpace: "فضاء الفريق", backSite: "العودة إلى الموقع", secure: "اتصال آمن",
    forgot: "نسيت كلمة المرور؟ اتصل بنا على", heroText: "زيوت المحركات ومواد التشحيم والسوائل التقنية مع التوصيل إلى كامل ولايات الجمهورية.",
    b1: "الطلب عبر الإنترنت", b1d: "كل المنتجات مع التوصيل إلى عنوانك", b2: "تتبّع التوصيل", b2d: "حالة كل طلب في الوقت الحقيقي",
    b3: "عروض الأسعار والفواتير", b3d: "اقبل عروضك واطبع فواتيرك", b4: "أسعار المهنيين", b4d: "ورشات، محطات وقود، موزّعون، أساطيل",
    registerTitle: "إنشاء حسابي", registerSub: "اطلب بسرعة أكبر وتابع توصيلاتك.", fullName: "الاسم واللقب", phone: "الهاتف",
    youAre: "أنت", company: "الشركة", city: "الولاية", address: "العنوان", pwMin: "كلمة المرور (6 أحرف على الأقل)", register: "إنشاء حسابي",
    hello: "مرحباً", clientSince: "عميل منذ", reorderLast: "إعادة طلبي الأخير", logout: "خروج",
    kOrders: "الطلبات", kInProgress: "قيد التنفيذ", kYear: "مشتريات هذا العام", kTotal: "في المجموع", kDue: "المبلغ المتبقي", kDueSub: "على الطلبات المسلَّمة",
    kQuotes: "عروض بانتظار ردّك", kQuotesSub: "في انتظار موافقتك",
    tabFav: "منتجاتي المعتادة", tabOrders: "طلباتي", tabQuotes: "عروض الأسعار", tabInfo: "معلوماتي",
    favEmpty: "ستظهر هنا المنتجات التي طلبتها لتعيد شراءها بنقرة واحدة.", seeCatalog: "تصفّح المنتجات",
    orderedTimes: "طُلب {n} مرّات", lastBuy: "آخر شراء", buyAgain: "إعادة الشراء", unavailable: "غير متوفّر",
    added: "أُضيف إلى السلة", addedN: "تمّت إضافة {n} منتج إلى السلة", productUnavailable: "المنتج غير متوفّر حالياً",
    num: "الرقم", date: "التاريخ", status: "الحالة", total: "المجموع", paid: "المدفوع", payment: "الدفع", invoice: "الفاتورة", noOrders: "لا توجد طلبات بعد.",
    all: "الكل", inProgress: "قيد التنفيذ", delivered: "المسلَّمة", qty: "الكمية", product: "المنتج", unitPrice: "سعر الوحدة", subtotal: "المجموع الفرعي", discount: "تخفيض",
    delivery: "التوصيل", free: "مجاني", deliveryAddress: "عنوان التوصيل", tracking: "متابعة الطلب", remaining: "المبلغ المتبقي", close: "إغلاق",
    validUntil: "صالح إلى غاية", amount: "المبلغ", toValidate: "بانتظار ردّك", accept: "قبول العرض", refuse: "رفض",
    refuseWhy: "لماذا ترفض هذا العرض؟ (اختياري)", acceptedMsg: "شكراً! سيتّصل بك المستشار التجاري قريباً.", refusedMsg: "تمّ رفض العرض",
    noQuotes: "لا توجد عروض أسعار. تحتاج سعراً لكمية كبيرة؟", askQuote: "اطلب عرض سعر", print: "طباعة", yourContact: "المستشار التجاري", quote: "عرض سعر",
    infoTitle: "بيانات الاتصال وعنوان التوصيل", taxId: "المعرّف الجبائي (اختياري)", companyOpt: "الشركة (اختياري)", save: "حفظ",
    saved: "تمّ حفظ المعلومات", usedByDriver: "يستعمله عون التوصيل", prefilled: "يُملأ تلقائياً عند كل طلب", pwTitle: "كلمة المرور",
    currentPw: "كلمة المرور الحالية", newPw: "كلمة المرور الجديدة", confirm: "تأكيد كلمة المرور", changePw: "تغيير كلمة المرور", pwChanged: "تمّ تغيير كلمة المرور",
    pwMismatch: "كلمتا المرور غير متطابقتين", loading: "جارٍ التحميل…", language: "اللغة",
  },
};

const AR_STATUS = {
  order: { en_attente: "في الانتظار", confirmee: "مؤكَّد", en_preparation: "قيد التحضير", en_livraison: "قيد التوصيل", livree: "تمّ التسليم", echec: "تعذّر التوصيل", annulee: "ملغى" },
  payment: { non_paye: "غير مدفوع", partiel: "مدفوع جزئياً", paye: "مدفوع" },
  quote: { brouillon: "مسودّة", envoye: "بانتظار ردّك", accepte: "مقبول", refuse: "مرفوض", converti: "تحوّل إلى طلب", expire: "منتهي الصلاحية" },
  customer: { particulier: "فرد", garage: "ورشة ميكانيك", station: "محطة وقود", revendeur: "موزّع", entreprise: "شركة / أسطول", industriel: "صناعي", agricole: "فلاحي" },
};
const FR_STATUS = {
  order: Object.fromEntries(Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])),
  payment: Object.fromEntries(Object.entries(PAYMENT_STATUS).map(([k, v]) => [k, v.label])),
  quote: { ...Object.fromEntries(Object.entries(QUOTE_STATUS).map(([k, v]) => [k, v.label])), envoye: "À valider" },
  customer: CUSTOMER_TYPES,
};

export const CITIES_AR = {
  Tunis: "تونس", Ariana: "أريانة", "Ben Arous": "بن عروس", Manouba: "منوبة", Nabeul: "نابل", Zaghouan: "زغوان", Bizerte: "بنزرت", "Béja": "باجة",
  Jendouba: "جندوبة", "Le Kef": "الكاف", Siliana: "سليانة", Sousse: "سوسة", Monastir: "المنستير", Mahdia: "المهدية", Sfax: "صفاقس", Kairouan: "القيروان",
  Kasserine: "القصرين", "Sidi Bouzid": "سيدي بوزيد", "Gabès": "قابس", "Médenine": "مدنين", Tataouine: "تطاوين", Gafsa: "قفصة", Tozeur: "توزر", "Kébili": "قبلي",
};

const AR_ERRORS = {
  "Identifiants incorrects": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  "Compte désactivé, contactez l'administrateur": "هذا الحساب معطّل، يُرجى الاتصال بنا",
  "Compte de l'équipe : connectez-vous depuis l'espace équipe (/equipe).": "هذا حساب لفريق العمل: سجّل الدخول من فضاء الفريق.",
  "Mot de passe actuel incorrect": "كلمة المرور الحالية غير صحيحة",
  "Nouveau mot de passe : 6 caractères minimum": "كلمة المرور الجديدة: 6 أحرف على الأقل",
  "Tous les champs obligatoires doivent être remplis": "يُرجى ملء كل الخانات الإجبارية",
  "Mot de passe : 6 caractères minimum": "كلمة المرور: 6 أحرف على الأقل",
  "Un compte existe déjà avec cet email": "يوجد حساب مسجّل بهذا البريد الإلكتروني",
  "Ce numéro est déjà utilisé par un autre client": "رقم الهاتف مستعمل من قبل عميل آخر",
  "Ce devis n'attend plus de réponse": "هذا العرض لم يعد ينتظر ردّاً",
  "Aucune commande trouvée avec ces informations": "لم نجد أيّ طلب بهذه المعلومات",
  "Numéro de commande et téléphone requis": "رقم الطلب ورقم الهاتف مطلوبان",
  "Ce code promo a atteint sa limite d'utilisation": "بلغ رمز التخفيض الحدّ الأقصى للاستعمال",
  "Ce code promo a expiré": "انتهت صلاحية رمز التخفيض",
  "Ce code promo n'est pas encore actif": "رمز التخفيض غير مفعّل بعد",
  "Ce code promo n'est pas valable ici": "رمز التخفيض غير صالح هنا",
  "Code promo invalide": "رمز التخفيض غير صحيح",
  "La commande est vide": "الطلب فارغ",
  "Produit introuvable ou indisponible": "المنتج غير موجود أو غير متوفّر",
  "Client requis (nom et téléphone)": "الاسم ورقم الهاتف مطلوبان",
  "Nom, message et un moyen de contact requis": "الاسم والرسالة ووسيلة اتصال مطلوبة",
};
const AR_ERROR_PATTERNS = [
  [/^Code valable dès (.+) DT d'achat$/, (m) => `هذا الرمز صالح ابتداءً من ${m[1]} د.ت من المشتريات`],
  [/^Stock insuffisant pour « (.+) » \(disponible : (.+)\)$/, (m) => `الكمية المتوفّرة غير كافية من «${m[1]}» (المتوفّر: ${m[2]})`],
];
const TYPES_AR = { "Synthétique": "اصطناعي", "Semi-synthétique": "نصف اصطناعي", "Minérale": "معدني", Graisse: "شحم", Liquide: "سائل", Autre: "أخرى" };

export function makeT(lang) {
  const d = D[lang] || D.fr;
  const t = (k, vars) => {
    let s = d[k] ?? D.fr[k] ?? k;
    for (const [n, v] of Object.entries(vars || {})) s = s.replace(`{${n}}`, v);
    return s;
  };
  t.status = (kind, key) => (lang === "ar" ? AR_STATUS : FR_STATUS)[kind]?.[key] || key;
  t.city = (c) => (lang === "ar" ? CITIES_AR[c] || c : c);
  t.error = (msg) => {
    if (lang !== "ar") return msg;
    if (AR_ERRORS[msg]) return AR_ERRORS[msg];
    for (const [re, f] of AR_ERROR_PATTERNS) { const m = String(msg).match(re); if (m) return f(m); }
    return msg;
  };
  t.lang = lang;
  t.dir = lang === "ar" ? "rtl" : "ltr";
  // texte propre à une page : t.l("Français", "عربي")
  t.l = (fr, ar) => (lang === "ar" ? ar : fr);
  // contenus de la base (gammes, produits) : version arabe si elle existe
  t.cat = (c) => (lang === "ar" && c?.nameAr) || c?.name || "";
  t.catDesc = (c) => (lang === "ar" && c?.descriptionAr) || c?.description || "";
  t.desc = (p) => (lang === "ar" && p?.descriptionAr) || p?.description || "";
  t.usage = (p) => (lang === "ar" && p?.usageAr) || p?.usage || "";
  t.type = (v) => (lang === "ar" && TYPES_AR[v]) || v || "";
  t.date = (v) => (v ? new Date(v).toLocaleDateString(lang === "ar" ? "ar-TN-u-nu-latn" : "fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "—");
  t.money = (v) => {
    const n = Number(v || 0).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    return lang === "ar" ? `${n} د.ت` : `${n} DT`;
  };
  return t;
}
