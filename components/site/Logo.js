// tagline : true (texte par défaut), false, ou [ligne 1, ligne 2]
export default function Logo({ name = "LubriPlus", light = false, tagline = true }) {
  const [a, b] = splitName(name);
  const lines = Array.isArray(tagline) ? tagline : ["Lubrifiants", "& fluides auto"];
  return (
    <span dir="ltr" className="flex items-center gap-3">
      <span className={`font-display whitespace-nowrap text-[28px] sm:text-[34px] font-bold uppercase leading-none tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        {a}<span className="text-brand-500">{b}</span>
      </span>
      {tagline && (
        <span className={`hidden border-l pl-3 text-[11px] font-semibold uppercase leading-tight tracking-wider sm:block ${light ? "border-white/30 text-white/70" : "border-ink-200 text-ink-700"}`}>
          {lines[0]}<br />{lines[1]}
        </span>
      )}
    </span>
  );
}

function splitName(n) {
  const m = n.match(/^(.+?)([A-Z][a-z]+)$/);
  return m ? [m[1], m[2]] : [n, ""];
}
