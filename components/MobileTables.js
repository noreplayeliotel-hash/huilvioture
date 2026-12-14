"use client";
import { useEffect } from "react";

// Sur mobile, les tableaux ".table" s'affichent en fiches (voir globals.css).
// Ce composant recopie le titre de chaque colonne dans data-label pour que chaque ligne reste lisible.
function label(table) {
  const heads = [];
  table.querySelectorAll("thead tr:last-child th").forEach((th) => {
    const span = Number(th.getAttribute("colspan")) || 1;
    for (let i = 0; i < span; i++) heads.push(th.textContent.trim());
  });
  if (!heads.length) return;
  table.querySelectorAll("tbody tr, tfoot tr").forEach((tr) => {
    let col = 0;
    for (const td of tr.children) {
      const span = Number(td.getAttribute("colspan")) || 1;
      const l = span > 1 ? "" : heads[col] || "";
      if (td.getAttribute("data-label") !== l) td.setAttribute("data-label", l);
      if (span > 1) td.setAttribute("data-wide", "");
      col += span;
    }
  });
}

export default function MobileTables() {
  useEffect(() => {
    let t;
    const run = () => { clearTimeout(t); t = setTimeout(() => document.querySelectorAll("table.table").forEach(label), 60); };
    run();
    const mo = new MutationObserver(run);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); clearTimeout(t); };
  }, []);
  return null;
}
