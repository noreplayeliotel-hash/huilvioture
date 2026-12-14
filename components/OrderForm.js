"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserPlus, Search, ShoppingCart, FileText, Send, AlertTriangle } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { money } from "@/lib/format";
import { PAYMENT_METHODS, CUSTOMER_TYPES, CITIES, ORDER_SOURCES } from "@/lib/constants";
import { useToast } from "./Toast";
import { Field, PageHeader, Spinner } from "./ui";

const PRO = ["garage", "station", "revendeur", "entreprise", "industriel", "agricole"];

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// mode "order" (commande, stock réservé) ou "quote" (devis : proposition sans réservation)
export default function OrderForm({ role, backHref, mode = "order", quoteId }) {
  const isQuote = mode === "quote";
  const router = useRouter();
  const { toast } = useToast();
  const { data: pData } = useFetch("/api/products?active=true");
  const { data: cData, reload: reloadCustomers } = useFetch("/api/customers");
  const { data: lData } = useFetch(role === "admin" ? "/api/users?role=livreur" : null);
  const products = pData?.items || [];
  const customers = (cData?.items || []).filter((c) => c.active !== false);
  const livreurs = (lData?.items || []).filter((u) => u.active !== false);

  const [customerId, setCustomerId] = useState("");
  const [cSearch, setCSearch] = useState("");
  const [newCustomer, setNewCustomer] = useState(null);
  const [lines, setLines] = useState([]);
  const [pSearch, setPSearch] = useState("");
  const [o, setO] = useState({ discount: 0, deliveryFee: 0, paymentMethod: "especes", amountPaid: "", deliveryDate: "", notes: "", livreur: "", source: "admin", address: "", city: "", promoCode: "", validUntil: inDays(15), conditions: "Prix TTC en dinars. Livraison sous 48 h après confirmation. Paiement à la livraison sauf accord." });
  const [saving, setSaving] = useState(false);
  const { data: qData } = useFetch(quoteId ? `/api/quotes/${quoteId}` : null);

  // Client présélectionné (?customer=ID depuis la fiche client)
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("customer");
    if (c) setCustomerId(c);
  }, []);

  // Modification d'un devis existant
  useEffect(() => {
    const q = qData?.item;
    if (!q) return;
    setCustomerId(q.customer?._id || q.customer);
    setLines(q.items.map((i) => ({ product: String(i.product), name: i.name, stock: 0, qty: i.qty, unitPrice: i.unitPrice })));
    setO((x) => ({ ...x, discount: q.discount || 0, deliveryFee: q.deliveryFee || 0, notes: q.notes || "", address: q.address || "", city: q.city || "", validUntil: q.validUntil ? q.validUntil.slice(0, 10) : x.validUntil, conditions: q.conditions || "" }));
  }, [qData]);
  useEffect(() => {
    if (!products.length) return;
    setLines((ls) => ls.map((l) => ({ ...l, stock: products.find((p) => p._id === l.product)?.stock ?? l.stock })));
  }, [products.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const customer = customers.find((c) => c._id === customerId);
  const isPro = PRO.includes(customer?.type || newCustomer?.type);

  const filteredCustomers = useMemo(() => {
    const s = cSearch.toLowerCase();
    return customers.filter((c) => !s || `${c.name} ${c.phone} ${c.company || ""} ${c.city || ""}`.toLowerCase().includes(s)).slice(0, 8);
  }, [customers, cSearch]);

  const filteredProducts = useMemo(() => {
    const s = pSearch.toLowerCase();
    return products.filter((p) => !s || `${p.name} ${p.brand || ""} ${p.viscosity || ""} ${p.sku || ""}`.toLowerCase().includes(s)).slice(0, 12);
  }, [products, pSearch]);

  const addProduct = (p) => {
    setLines((ls) => {
      const ex = ls.find((l) => l.product === p._id);
      if (ex) return ls.map((l) => (l.product === p._id ? { ...l, qty: l.qty + 1 } : l));
      return [...ls, { product: p._id, name: p.name, stock: p.stock, qty: 1, unitPrice: isPro && p.proPrice ? p.proPrice : p.price, price: p.price, proPrice: p.proPrice }];
    });
  };
  const upd = (i, k, v) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const subtotal = lines.reduce((s, l) => s + Number(l.qty || 0) * Number(l.unitPrice || 0), 0);
  const total = Math.max(0, subtotal - Number(o.discount || 0) + Number(o.deliveryFee || 0));

  const submit = async (send) => {
    if (!customerId && !newCustomer) return toast("Choisissez ou créez un client", "error");
    if (newCustomer && (!newCustomer.name || !newCustomer.phone)) return toast("Nom et téléphone du nouveau client requis", "error");
    if (!lines.length) return toast("Ajoutez au moins un produit", "error");
    const bad = lines.find((l) => l.qty > l.stock);
    if (bad && !isQuote) return toast(`Stock insuffisant : ${bad.name} (${bad.stock})`, "error");
    setSaving(true);
    try {
      const body = {
        ...o,
        send,
        items: lines.map((l) => ({ product: l.product, qty: Number(l.qty), unitPrice: Number(l.unitPrice) })),
        amountPaid: Number(o.amountPaid || 0),
      };
      if (customerId) body.customer = customerId;
      else Object.assign(body, { customerName: newCustomer.name, customerPhone: newCustomer.phone, customerType: newCustomer.type, address: o.address || newCustomer.address, city: o.city || newCustomer.city });
      if (!body.address) delete body.address;
      if (!body.city) delete body.city;
      if (isQuote) {
        const r = await api(quoteId ? `/api/quotes/${quoteId}` : "/api/quotes", { method: quoteId ? "PUT" : "POST", body });
        if (quoteId && send && r.item.status === "brouillon") await api(`/api/quotes/${quoteId}`, { method: "PATCH", body: { status: "envoye" } });
        toast(`Devis ${r.item.number} ${quoteId ? "mis à jour" : "créé"}`);
        reloadCustomers();
        router.push(`${backHref}?open=${r.item._id}`);
        return;
      }
      if (!body.promoCode) delete body.promoCode;
      const r = await api("/api/orders", { method: "POST", body });
      toast(`Commande ${r.number} créée`);
      reloadCustomers();
      router.push(backHref);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={isQuote ? (quoteId ? `Modifier le devis ${qData?.item?.number || ""}` : "Nouveau devis") : "Nouvelle commande"}
        subtitle={isQuote ? "Proposition de prix au client : le stock n'est réservé qu'à la conversion en commande" : "Saisie d'une vente pour un client (garage, revendeur, particulier…)"}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Client */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-ink-900">1. Client</h2>
              <button className="btn-ghost btn-sm" onClick={() => { setNewCustomer(newCustomer ? null : { type: "garage" }); setCustomerId(""); }}>
                <UserPlus size={14} /> {newCustomer ? "Choisir un client existant" : "Nouveau client"}
              </button>
            </div>
            {newCustomer ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nom *"><input className="input" value={newCustomer.name || ""} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} /></Field>
                <Field label="Téléphone *"><input className="input" value={newCustomer.phone || ""} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} /></Field>
                <Field label="Type">
                  <select className="input" value={newCustomer.type} onChange={(e) => setNewCustomer({ ...newCustomer, type: e.target.value })}>
                    {Object.entries(CUSTOMER_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
                <Field label="Ville">
                  <select className="input" value={newCustomer.city || ""} onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}>
                    <option value="">—</option>
                    {CITIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Adresse" className="sm:col-span-2"><input className="input" value={newCustomer.address || ""} onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })} /></Field>
              </div>
            ) : customer ? (
              <div className="flex items-start justify-between rounded-lg border border-brand-200 bg-brand-50 p-3">
                <div className="text-sm">
                  <p className="font-bold text-ink-900">{customer.name} {customer.company && <span className="font-normal text-slate-500">— {customer.company}</span>}</p>
                  <p className="text-slate-600">{customer.phone} · {customer.city || "—"} · {CUSTOMER_TYPES[customer.type]}</p>
                  {customer.debt > 0 && <p className="mt-1 font-semibold text-red-600">Reste à payer : {money(customer.debt)}{customer.creditLimit > 0 && ` / plafond ${money(customer.creditLimit)}`}</p>}
                </div>
                <button className="btn-ghost btn-sm" onClick={() => setCustomerId("")}>Changer</button>
              </div>
            ) : (
              <div>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input className="input pl-9" placeholder="Rechercher par nom, téléphone, ville…" value={cSearch} onChange={(e) => setCSearch(e.target.value)} />
                </div>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {filteredCustomers.length === 0 && <p className="p-3 text-sm text-slate-400">Aucun client trouvé</p>}
                  {filteredCustomers.map((c) => (
                    <button key={c._id} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => setCustomerId(c._id)}>
                      <span><b>{c.name}</b> <span className="text-slate-500">{c.phone} · {c.city}</span></span>
                      <span className="text-xs text-slate-400">{CUSTOMER_TYPES[c.type]}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {isPro && <p className="mt-2 text-xs font-semibold text-blue-600">Client professionnel : tarifs pro appliqués automatiquement.</p>}
          </div>

          {/* Produits */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold text-ink-900">2. Produits</h2>
            <div className="relative mb-2">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Rechercher un produit (nom, viscosité, réf.)…" value={pSearch} onChange={(e) => setPSearch(e.target.value)} />
            </div>
            <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
              {filteredProducts.map((p) => (
                <button key={p._id} disabled={!isQuote && p.stock <= 0} onClick={() => addProduct(p)} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-brand-400 hover:bg-brand-50 disabled:opacity-40">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="text-xs text-slate-500">Stock : {p.stock} · {money(isPro && p.proPrice ? p.proPrice : p.price)}</span>
                  </span>
                  <Plus size={16} className="shrink-0 text-brand-500" />
                </button>
              ))}
            </div>
            {lines.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Produit</th><th className="w-24">Qté</th><th className="w-32">Prix unit.</th><th className="text-right">Total</th><th></th></tr></thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={l.product}>
                        <td>
                          <p className="font-semibold">{l.name}</p>
                          <p className={`flex items-center gap-1 text-xs ${l.qty > l.stock ? "text-red-600" : "text-slate-400"}`}>{l.qty > l.stock && isQuote && <AlertTriangle size={12} />}Stock : {l.stock}{l.qty > l.stock && isQuote && " — à commander"}</p>
                        </td>
                        <td><input type="number" min="1" className="input" value={l.qty} onChange={(e) => upd(i, "qty", Math.max(1, parseInt(e.target.value) || 1))} /></td>
                        <td><input type="number" step="0.001" className="input" value={l.unitPrice} onChange={(e) => upd(i, "unitPrice", e.target.value)} /></td>
                        <td className="text-right font-semibold tabular-nums">{money(l.qty * l.unitPrice)}</td>
                        <td><button className="p-1 text-slate-400 hover:text-red-600" onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Livraison */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold text-ink-900">3. {isQuote ? "Livraison & conditions" : "Livraison"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Adresse de livraison" hint="Vide = adresse du client"><input className="input" value={o.address} onChange={(e) => setO({ ...o, address: e.target.value })} /></Field>
              <Field label="Ville">
                <select className="input" value={o.city} onChange={(e) => setO({ ...o, city: e.target.value })}>
                  <option value="">Ville du client</option>
                  {CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              {isQuote ? (
                <Field label="Valable jusqu'au"><input type="date" className="input" value={o.validUntil} min={inDays(0)} onChange={(e) => setO({ ...o, validUntil: e.target.value })} /></Field>
              ) : (
                <Field label="Date de livraison prévue"><input type="date" className="input" value={o.deliveryDate} onChange={(e) => setO({ ...o, deliveryDate: e.target.value })} /></Field>
              )}
              {isQuote && <Field label="Conditions commerciales (imprimées sur le devis)" className="sm:col-span-2"><textarea className="input" value={o.conditions} onChange={(e) => setO({ ...o, conditions: e.target.value })} /></Field>}
              {role === "admin" && !isQuote && (
                <Field label="Livreur">
                  <select className="input" value={o.livreur} onChange={(e) => setO({ ...o, livreur: e.target.value })}>
                    <option value="">— Non assigné —</option>
                    {livreurs.map((l) => <option key={l._id} value={l._id}>{l.name} {l.zone && `(${l.zone})`}</option>)}
                  </select>
                </Field>
              )}
              {role === "admin" && !isQuote && (
                <Field label="Canal">
                  <select className="input" value={o.source} onChange={(e) => setO({ ...o, source: e.target.value })}>
                    {Object.entries(ORDER_SOURCES).filter(([k]) => k !== "site" && k !== "commercial").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Notes" className="sm:col-span-2"><textarea className="input" value={o.notes} onChange={(e) => setO({ ...o, notes: e.target.value })} /></Field>
            </div>
          </div>
        </div>

        {/* Récapitulatif */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-bold text-ink-900"><ShoppingCart size={18} /> Récapitulatif</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span>Sous-total</span><b className="tabular-nums">{money(subtotal)}</b></div>
              <Field label="Remise (DT)"><input type="number" step="0.001" min="0" className="input" value={o.discount} onChange={(e) => setO({ ...o, discount: e.target.value })} /></Field>
              <Field label="Frais de livraison (DT)"><input type="number" step="0.001" min="0" className="input" value={o.deliveryFee} onChange={(e) => setO({ ...o, deliveryFee: e.target.value })} /></Field>
              {!isQuote && <Field label="Code promo" hint="Remise ajoutée automatiquement si le code est valable"><input className="input uppercase" value={o.promoCode} onChange={(e) => setO({ ...o, promoCode: e.target.value.toUpperCase() })} placeholder="EX. PRO10" /></Field>}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg"><span className="font-bold">Total TTC</span><b className="tabular-nums text-brand-600">{money(total)}</b></div>
              {!isQuote && <>
              <Field label="Mode de paiement">
                <select className="input" value={o.paymentMethod} onChange={(e) => setO({ ...o, paymentMethod: e.target.value })}>
                  {Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="Montant encaissé maintenant" hint="Laisser vide si paiement à la livraison">
                <input type="number" step="0.001" min="0" max={total} className="input" value={o.amountPaid} onChange={(e) => setO({ ...o, amountPaid: e.target.value })} />
              </Field>
              </>}
            </div>
            {isQuote ? (
              <div className="mt-5 space-y-2">
                <button className="btn-primary w-full py-3" onClick={() => submit(true)} disabled={saving}>{saving ? <Spinner /> : <Send size={16} />} Enregistrer et marquer envoyé</button>
                <button className="btn-ghost w-full" onClick={() => submit(false)} disabled={saving}><FileText size={16} /> Enregistrer en brouillon</button>
              </div>
            ) : (
              <button className="btn-primary mt-5 w-full py-3" onClick={() => submit(false)} disabled={saving}>
                {saving && <Spinner />} Valider la commande
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
