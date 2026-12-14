"use client";
import { useEffect, useState } from "react";

/* Images de fond qui défilent en fondu (une seule image = fond fixe) */
export default function BannerSlideshow({ images, interval = 5000, className = "opacity-40" }) {
  const list = (images || []).filter(Boolean);
  const [i, setI] = useState(0);
  const key = list.join("|");
  useEffect(() => setI(0), [key]);
  useEffect(() => {
    if (list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), interval);
    return () => clearInterval(t);
  }, [key, interval, list.length]);
  return (
    <>
      {list.map((src, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${k === i ? className : "opacity-0"}`} />
      ))}
      {list.length > 1 && (
        <div className="absolute bottom-4 end-4 z-10 flex gap-1.5">
          {list.map((src, k) => (
            <button key={src} onClick={() => setI(k)} aria-label={`Image ${k + 1}`} className={`h-1.5 transition-all ${k === i ? "w-8 bg-brand-500" : "w-4 bg-white/50 hover:bg-white"}`} />
          ))}
        </div>
      )}
    </>
  );
}
