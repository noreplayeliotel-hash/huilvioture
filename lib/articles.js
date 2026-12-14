import { IMG } from "./images";

export const ARTICLES = [
  {
    slug: "bien-choisir-huile-moteur",
    title: "Comment bien choisir son huile moteur ?",
    date: "2026-11-20",
    image: IMG.pouring,
    excerpt: "Viscosité, normes ACEA et API, préconisations constructeur : les repères essentiels pour ne pas se tromper.",
    body: [
      "Le premier réflexe est de consulter le carnet d'entretien de votre véhicule : le constructeur y indique la viscosité (par exemple 5W30) et la norme exigée (ACEA C3, API SP, VW 504.00…).",
      "La viscosité se lit en deux parties. Le chiffre avant le « W » (Winter) indique la fluidité à froid : plus il est bas, plus l'huile circule vite au démarrage. Le chiffre après le « W » indique la tenue à chaud.",
      "Les huiles synthétiques offrent la meilleure protection et des intervalles de vidange plus longs. Les semi-synthétiques sont un bon compromis pour les véhicules de plus de 10 ans. Les minérales conviennent aux moteurs anciens.",
      "Les véhicules diesel équipés d'un filtre à particules (FAP) nécessitent impérativement une huile « Low SAPS » (ACEA C2, C3 ou C4) pour ne pas encrasser le filtre.",
      "En cas de doute, nos conseillers vous orientent gratuitement par téléphone ou via le formulaire de contact.",
    ],
  },
  {
    slug: "vidange-poids-lourds",
    title: "Poids lourds : réduire les coûts d'entretien de votre flotte",
    date: "2026-10-08",
    image: IMG.truck,
    excerpt: "Allonger les intervalles de vidange sans risque grâce aux huiles adaptées aux moteurs Euro 5 et Euro 6.",
    body: [
      "Pour une flotte de camions ou de bus, la lubrification représente un poste de coût récurrent. Une huile adaptée permet d'allonger les intervalles de vidange et de réduire la consommation de carburant.",
      "Les moteurs Euro 5 et Euro 6 exigent des huiles répondant aux normes ACEA E6 ou E7 et API CK-4. Les huiles 10W40 synthétiques permettent des vidanges jusqu'à 100 000 km selon les préconisations.",
      "Nous proposons des contrats d'approvisionnement avec livraison planifiée en bidons de 20 L ou fûts de 208 L, et un suivi de consommation par véhicule.",
    ],
  },
  {
    slug: "huiles-hydrauliques-engins",
    title: "Huiles hydrauliques : HM ou HV, que choisir ?",
    date: "2026-09-15",
    image: IMG.hydraulic,
    excerpt: "Engins de chantier, presses, machines agricoles : comprendre les classes de viscosité ISO.",
    body: [
      "Les huiles hydrauliques HM conviennent aux machines travaillant à température stable, en atelier ou en usine. Les huiles HV, à haut indice de viscosité, sont recommandées pour les engins travaillant en extérieur, avec de fortes variations de température.",
      "Le grade ISO (32, 46, 68…) correspond à la viscosité à 40 °C. Le grade 46 est le plus répandu pour les pelleteuses et chargeuses.",
      "Une huile hydraulique contaminée réduit la durée de vie des pompes. Pensez à contrôler régulièrement l'état de l'huile et des filtres.",
    ],
  },
];

// Version arabe des articles
const AR = {
  "bien-choisir-huile-moteur": {
    "title": "كيف تختار زيت محرّكك؟",
    "excerpt": "اللزوجة، معايير ACEA و API، توصيات الصانع: أهمّ النقاط حتى لا تخطئ الاختيار.",
    "body": [
      "أوّل خطوة هي الرجوع إلى دفتر صيانة سيارتك: يحدّد فيه الصانع اللزوجة المطلوبة (مثلاً 5W30) والمعيار المطلوب (ACEA C3، API SP، VW 504.00…).",
      "تُقرأ اللزوجة على جزأين. الرقم الذي قبل حرف «W» (الشتاء) يدلّ على سيولة الزيت في البرد: كلّما كان أصغر، دار الزيت بسرعة أكبر عند التشغيل. أمّا الرقم الذي بعد «W» فيدلّ على تحمّله للحرارة.",
      "توفّر الزيوت الاصطناعية أفضل حماية وتسمح بفترات أطول بين تغيير الزيت. الزيوت نصف الاصطناعية حلّ وسط جيّد للسيارات التي يتجاوز عمرها 10 سنوات، أمّا الزيوت المعدنية فتناسب المحرّكات القديمة.",
      "سيارات الديزل المجهّزة بمصفاة الجزيئات (FAP) تحتاج وجوباً إلى زيت «Low SAPS» (ACEA C2 أو C3 أو C4) حتى لا تنسدّ المصفاة.",
      "إن كان لديك أيّ شكّ، يرشدك مستشارونا مجاناً عبر الهاتف أو من خلال استمارة الاتصال."
    ]
  },
  "vidange-poids-lourds": {
    "title": "الوزن الثقيل: خفّض تكاليف صيانة أسطولك",
    "excerpt": "إطالة الفترات بين تغيير الزيت دون مخاطر بفضل زيوت تناسب محرّكات يورو 5 ويورو 6.",
    "body": [
      "بالنسبة لأسطول من الشاحنات أو الحافلات، يمثّل التشحيم تكلفة متكرّرة. الزيت المناسب يسمح بإطالة الفترات بين تغيير الزيت وبتقليص استهلاك الوقود.",
      "تتطلّب محرّكات يورو 5 ويورو 6 زيوتاً مطابقة لمعايير ACEA E6 أو E7 و API CK-4. وتسمح زيوت 10W40 الاصطناعية بتغيير الزيت كلّ 100 000 كلم حسب التوصيات.",
      "نقترح عقود تزويد مع توصيل مبرمج في علب 20 لتراً أو براميل 208 لترات، ومتابعة الاستهلاك لكلّ عربة."
    ]
  },
  "huiles-hydrauliques-engins": {
    "title": "الزيوت الهيدروليكية: HM أم HV؟",
    "excerpt": "آليات الأشغال، المكابس، المعدّات الفلاحية: افهم درجات اللزوجة ISO.",
    "body": [
      "تناسب الزيوت الهيدروليكية HM الماكينات التي تعمل في حرارة مستقرّة داخل الورشة أو المصنع. أمّا زيوت HV ذات مؤشّر اللزوجة المرتفع، فيُنصح بها للآليات التي تعمل في الهواء الطلق مع تقلّبات كبيرة في الحرارة.",
      "درجة ISO (32، 46، 68…) تمثّل اللزوجة عند 40 درجة. والدرجة 46 هي الأكثر استعمالاً في الحفّارات والجرّافات.",
      "الزيت الهيدروليكي الملوّث يقلّص عمر المضخّات. احرص على مراقبة حالة الزيت والمصافي بانتظام."
    ]
  }
};

export function articleOf(a, lang) {
  return lang === "ar" && AR[a.slug] ? { ...a, ...AR[a.slug] } : a;
}
