// Traductions arabes des gammes et produits du site public. Idempotent : ne remplit que les champs vides.
// Seul : npm run seed:ar   (appelé aussi par npm run seed)
import mongoose from "mongoose";
import { pathToFileURL } from "url";
import { Category, Product } from "../models/index.js";

const CATS = {
  "huiles-moteur-essence": ["زيوت محركات البنزين", "زيوت اصطناعية ونصف اصطناعية لمحركات البنزين."],
  "huiles-moteur-diesel": ["زيوت محركات الديزل", "حماية طويلة المدى لمحركات الديزل الحديثة والقديمة."],
  "poids-lourds": ["الوزن الثقيل", "مواد تشحيم عالية الأداء للشاحنات والحافلات والآليات."],
  moto: ["الدراجات النارية", "زيوت ثنائية ورباعية الأشواط للدراجات النارية والسكوتر."],
  transmission: ["ناقل الحركة", "زيوت علب السرعة والجسور وعلب السرعة الأوتوماتيكية."],
  hydraulique: ["الزيوت الهيدروليكية", "زيوت هيدروليكية HM / HV للآليات والماكينات."],
  industrie: ["الصناعة", "زيوت الضواغط والمسننات والتوربينات."],
  agricole: ["الفلاحة", "زيوت متعددة الوظائف للجرارات والمعدات الفلاحية."],
  graisses: ["الشحوم", "شحوم الليثيوم والكالسيوم ومتعددة الاستعمالات."],
  "liquides-techniques": ["السوائل التقنية", "سوائل التبريد والفرامل وغسيل الزجاج."],
};
export const USAGE_AR = {
  "Essence & diesel récents": "محركات البنزين والديزل الحديثة", Essence: "محركات البنزين", "Hybrides & essence": "السيارات الهجينة والبنزين",
  "Moteurs anciens": "المحركات القديمة", Diesel: "محركات الديزل", "Diesel avec FAP": "ديزل مجهّز بمصفاة الجزيئات", "Camions & bus": "الشاحنات والحافلات",
  Flottes: "الأساطيل", "Euro 5/6": "محركات يورو 5 و6", "Motos 4 temps": "الدراجات النارية رباعية الأشواط", "Scooters 2 temps": "السكوتر ثنائي الأشواط",
  "Boîtes manuelles": "علب السرعة اليدوية", Ponts: "الجسور", "Boîtes automatiques": "علب السرعة الأوتوماتيكية", "Engins & presses": "الآليات والمكابس",
  "Engins extérieurs": "الآليات في الهواء الطلق", Compresseurs: "الضواغط", "Réducteurs": "المخفّضات", Tracteurs: "الجرارات",
  "Roulements, châssis": "المحامل والهيكل", Ateliers: "الورشات", "Agricole, marine": "الفلاحة والملاحة", "Tous véhicules": "كل أنواع العربات",
  Freins: "الفرامل", "Diesel SCR": "ديزل مجهّز بنظام SCR",
};
const TYPE_AR = { "Synthétique": "اصطناعي", "Semi-synthétique": "نصف اصطناعي", "Minérale": "معدني", Graisse: "شحم", Liquide: "سائل" };

function describe(p) {
  const base = String(p.description || p.name).split(" — ")[0].trim();
  const usage = USAGE_AR[p.usage] || p.usage || "";
  const type = TYPE_AR[p.type] || "";
  return [
    `${base} — منتج ${type ? type + " " : ""}عالي الجودة.`,
    p.specs ? `مطابق للمواصفات ${p.specs}.` : "",
    usage ? `يُنصح به لـ: ${usage}.` : "",
  ].filter(Boolean).join(" ");
}

export async function seedArabic() {
  let c = 0, n = 0;
  for (const cat of await Category.find().lean()) {
    const t = CATS[cat.slug];
    if (!t) continue;
    const set = {};
    if (!cat.nameAr) set.nameAr = t[0];
    if (!cat.descriptionAr) set.descriptionAr = t[1];
    if (Object.keys(set).length) { await Category.updateOne({ _id: cat._id }, { $set: set }); c++; }
  }
  for (const p of await Product.find().lean()) {
    const set = {};
    if (!p.descriptionAr) set.descriptionAr = describe(p);
    if (!p.usageAr && USAGE_AR[p.usage]) set.usageAr = USAGE_AR[p.usage];
    if (Object.keys(set).length) { await Product.updateOne({ _id: p._id }, { $set: set }); n++; }
  }
  console.log(`✓ Arabe : ${c} gammes et ${n} produits traduits`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await seedArabic();
  await mongoose.disconnect();
}
