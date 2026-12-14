// Photos de décor du site : Unsplash (licence libre), chargées directement depuis Unsplash.
// Les images de contenu (produits, catégories, téléversements admin) sont, elles, stockées sur Cloudinary.
export const unsplashUrl = (id, w = 1400) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

// Photo par défaut de chaque gamme (envoyée sur Cloudinary par `npm run media:upload`)
export const CATEGORY_SOURCES = {
  "huiles-moteur-essence": "1527383418406-f85a3b146499",
  "huiles-moteur-diesel": "1486262715619-67b85e0b08d3",
  "poids-lourds": "1601584115197-04ecc0da31d7",
  moto: "1568772585407-9361f9bf3a87",
  transmission: "1767884162326-54d3e26d444a",
  hydraulique: "1630288214173-a119cf823388",
  industrie: "1496247749665-49cf5b1022e9",
  agricole: "1594771804886-a933bb2d609b",
  graisses: "1524514587686-e2909d726e9b",
  "liquides-techniques": "1628025164553-94443e50f9b1",
};
export const CATEGORY_IMAGES = Object.fromEntries(Object.entries(CATEGORY_SOURCES).map(([k, id]) => [k, unsplashUrl(id, 900)]));

export const IMG = {
  hero: unsplashUrl("1725289339928-06ee31684df5", 1920),
  pouring: unsplashUrl("1771340742493-52fbd5476ccb", 1200),
  garage: unsplashUrl("1676018366904-c083ed678e60", 1200),
  workshop: unsplashUrl("1760310936486-4dd450aab2a8", 1600),
  warehouse: unsplashUrl("1587293852726-70cdb56c2866", 1200),
  delivery: unsplashUrl("1614976523626-d598aafd4fda", 1200),
  barrels: unsplashUrl("1558617867-659c667b6809", 1200),
  factory: unsplashUrl("1496247749665-49cf5b1022e9", 1600),
  truck: unsplashUrl("1601584115197-04ecc0da31d7", 1600),
  engine: unsplashUrl("1486262715619-67b85e0b08d3", 1600),
  hydraulic: unsplashUrl("1630288214173-a119cf823388", 1200),
};

// Image de la gamme : celle enregistrée (Cloudinary), sinon la photo par défaut
export const categoryImage = (c) => c?.image || CATEGORY_IMAGES[c?.slug] || IMG.engine;
