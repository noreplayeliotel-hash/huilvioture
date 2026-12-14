"use client";
import { createContext, useContext, useEffect, useState } from "react";

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);
const KEY = "lp_cart_v1";

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(items)); }, [items, ready]);

  const add = (p, qty = 1) =>
    setItems((xs) => {
      const ex = xs.find((x) => x._id === p._id);
      const max = p.stock ?? 9999;
      if (ex) return xs.map((x) => (x._id === p._id ? { ...x, qty: Math.min(max, x.qty + qty) } : x));
      return [...xs, { _id: p._id, name: p.name, slug: p.slug, price: p.price, image: p.image, volume: p.volume, unit: p.unit, viscosity: p.viscosity, category: p.category, stock: p.stock, qty: Math.min(max, qty) }];
    });
  const setQty = (id, qty) => setItems((xs) => xs.map((x) => (x._id === id ? { ...x, qty: Math.max(1, Math.min(x.stock ?? 9999, qty)) } : x)));
  const remove = (id) => setItems((xs) => xs.filter((x) => x._id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((s, x) => s + x.qty, 0);
  const subtotal = items.reduce((s, x) => s + x.qty * x.price, 0);
  return <CartCtx.Provider value={{ items, add, setQty, remove, clear, count, subtotal, ready }}>{children}</CartCtx.Provider>;
}
