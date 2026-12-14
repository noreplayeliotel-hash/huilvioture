// Packshot produit dessiné (bidon / jerrican / fût / pot de graisse), en chaîne SVG.
// Utilisé à l'écran quand un produit n'a pas de photo, et par `npm run media:upload` pour créer l'image Cloudinary.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function packshotSVG(product = {}) {
  const accent = /^#[0-9a-f]{3,8}$/i.test(product.category?.color || "") ? product.category.color : "#e4581c";
  const vol = product.volume ? `${String(product.volume).replace(".", ",")} ${product.unit || "L"}` : "";
  const v = Number(product.volume || 1);
  const kind = product.unit === "kg" ? "pot" : v >= 200 ? "drum" : v >= 10 ? "jerrican" : "bottle";
  const title = product.viscosity || (product.type || "").toUpperCase() || "LUBRIPLUS";
  const line = (product.name || "").replace(/\s\d+([.,]\d+)?\s?(L|kg)$/i, "").replace(/^Lubri\s?/i, "").slice(0, 22).toUpperCase();
  const uid = String(product._id || product.slug || title).slice(-6).replace(/\W/g, "") || "p";
  const N = "Arial Narrow, Arial, Helvetica, sans-serif";

  const label = (x, y, w, h) => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h * 0.18}" fill="${accent}"/>
    <text x="${x + w / 2}" y="${y + h * 0.13}" text-anchor="middle" font-size="${h * 0.09}" font-weight="800" fill="#fff" font-family="${N}" letter-spacing="1">LUBRIPLUS</text>
    <text x="${x + w / 2}" y="${y + h * 0.42}" text-anchor="middle" font-size="${h * 0.17}" font-weight="900" fill="#1f1f1d" font-family="${N}">${esc(title)}</text>
    <text x="${x + w / 2}" y="${y + h * 0.6}" text-anchor="middle" font-size="${h * 0.075}" font-weight="700" fill="#3a3a37" font-family="Arial, Helvetica, sans-serif">${esc(line)}</text>
    <rect x="${x + w * 0.1}" y="${y + h * 0.7}" width="${w * 0.8}" height="1.2" fill="#d1d1ce"/>
    <text x="${x + w / 2}" y="${y + h * 0.88}" text-anchor="middle" font-size="${h * 0.11}" font-weight="800" fill="${accent}" font-family="${N}">${esc(vol)}</text>`;

  const shapes = {
    bottle: `
      <rect x="96" y="12" width="28" height="20" fill="${accent}"/>
      <rect x="94" y="28" width="32" height="6" fill="#1a1a18"/>
      <path d="M80 50 q2 -16 18 -16 h24 q16 0 18 16 l6 20 v148 q0 10 -10 10 h-52 q-10 0 -10 -10 v-148z" fill="url(#b${uid})"/>
      <rect x="83" y="60" width="4" height="150" fill="#fff" opacity="0.12"/>${label(79, 98, 62, 100)}`,
    jerrican: `
      <rect x="138" y="16" width="26" height="18" fill="${accent}"/>
      <path d="M40 46 h60 v-14 q0 -6 6 -6 h20 q6 0 6 6 v14 h22 q14 0 14 14 v158 q0 10 -10 10 h-114 q-10 0 -10 -10 v-158 q0 -14 6 -14z" fill="url(#b${uid})"/>
      <rect x="52" y="30" width="44" height="12" rx="6" fill="none" stroke="#2b2b29" stroke-width="6"/>${label(50, 92, 120, 110)}`,
    drum: `
      <rect x="45" y="22" width="130" height="200" fill="url(#d${uid})"/>
      <ellipse cx="110" cy="22" rx="65" ry="9" fill="${accent}"/>
      <ellipse cx="110" cy="22" rx="56" ry="6" fill="#000" opacity="0.2"/>
      <rect x="45" y="70" width="130" height="5" fill="#000" opacity="0.25"/>
      <rect x="45" y="170" width="130" height="5" fill="#000" opacity="0.25"/>${label(70, 84, 80, 80)}`,
    pot: `
      <rect x="48" y="62" width="124" height="160" fill="url(#b${uid})"/>
      <rect x="42" y="48" width="136" height="20" fill="${accent}"/>${label(58, 96, 104, 104)}`,
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 240" width="660" height="720" role="img" aria-label="${esc(product.name)}">
  <defs>
    <linearGradient id="b${uid}" x1="0" x2="1"><stop offset="0" stop-color="#2b2b29"/><stop offset="0.22" stop-color="#4a4a46"/><stop offset="0.5" stop-color="#262624"/><stop offset="1" stop-color="#121211"/></linearGradient>
    <linearGradient id="d${uid}" x1="0" x2="1"><stop offset="0" stop-color="${accent}"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.55" stop-color="${accent}"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></linearGradient>
  </defs>
  <ellipse cx="110" cy="230" rx="${kind === "bottle" ? 46 : 70}" ry="5" fill="#000" opacity="0.12"/>${shapes[kind]}
</svg>`;
}
