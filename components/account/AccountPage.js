"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShoppingBag, Truck, Wallet, FileText, RotateCcw, ShoppingCart, Phone, MapPin, Lock, Save, Package, Printer, CheckCircle2, X, Circle } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { CITIES } from "@/lib/constants";
import { useCart } from "@/components/site/Cart";
import { useToast } from "@/components/Toast";
import { Spinner } from "@/components/ui";
import { LangSwitch, useLang } from "./Lang";

const ORDER_C = { en_attente: "bg-amber-100 text-amber-800", confirmee: "bg-blue-100 text-blue-800", en_preparation: "bg-indigo-100 text-indigo-800", en_livraison: "bg-purple-100 text-purple-800", livree: "bg-green-100 text-green-800", echec: "bg-orange-100 text-orange-800", annulee: "bg-red-100 text-red-800" };
const PAY_C = { non_paye: "bg-red-100 text-red-700", partiel: "bg-amber-100 text-amber-800", paye: "bg-green-100 text-green-800" };
const QUOTE_C = { brouillon: "bg-slate-100", envoye: "bg-brand-500 text-white", accepte: "bg-green-100 text-green-800", refuse: "bg-red-100 text-red-700", converti: "bg-purple-100 text-purple-800", expire: "bg-amber-100 text-amber-800" };
const STEPS = ["en_attente", "confirmee", "en_preparation", "en_livraison", "livree"];

export default function AccountPage() {
  return <Account />;
}

function Badge({ c, children }) { return <span className={`badge ${c}`}>{children}</span>; }

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <div className="border-s-4 border-brand-500 bg-white p-4 shadow-sm">
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-500"><Icon size={14} className="text-brand-500" />{label}</p>
      <p className="mt-1 font-display text-3xl font-bold text-ink-900"><bdi>{value}</bdi></p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function Account() {
  const { t } = useLang();
  const router = useRouter();
  const { toast } = useToast();
  const cart = useCart();
  const { data, reload } = useFetch("/api/account");
  const { data: pData } = useFetch("/api/products?active=true");
  const { data: qData, reload: reloadQ } = useFetch("/api/quotes");
  const { data: oData } = useFetch("/api/orders?limit=200");
  const [tab, setTab] = useState("home");
  const [openQuote, setOpenQuote] = useState(null);
  const [openOrder, setOpenOrder] = useState(null);
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("tab"); if (v) setTab(v); }, []);
  if (!data) return <p className="py-24 text-center text-slate-400">{t("loading")}</p>;

  const u = data.user;
  const c = u?.customer || {};
  const st = data.stats || {};
  const products = pData?.items || [];
  const quotes = qData?.items || [];
  const orders = oData?.items || [];
  const lastOrder = orders[0];

  const addToCart = (productId, qty = 1) => {
    const p = products.find((x) => x._id === productId);
    if (!p || p.stock <= 0) { toast(t("productUnavailable"), "error"); return false; }
    cart.add(p, qty);
    return true;
  };
  const reorder = () => {
    if (!lastOrder) return;
    const n = lastOrder.items.filter((i) => addToCart(String(i.product), i.qty)).length;
    if (n) { toast(t("addedN", { n })); router.push("/panier"); }
  };
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); };
  const TABS = [["home", t("tabFav")], ["orders", t("tabOrders"), orders.length], ["quotes", t("tabQuotes"), quotes.length], ["info", t("tabInfo")]];

  return (
    <div className="bg-ink-50 pb-16">
      <div className="bg-ink-950 text-white">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-6">
          <div className="flex justify-end"><LangSwitch dark /></div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="kicker">{t("clientSpace")}</p>
              <h1 className="mt-2 font-display text-4xl font-bold uppercase">{t("hello")} {u?.name?.split(" ")[0]}</h1>
              <p className="mt-1 text-sm text-white/60">{c.company || t.status("customer", c.type)} · {t("clientSince")} {t.date(st.since)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {lastOrder && <button className="btn-primary" onClick={reorder}><RotateCcw size={16} /> {t("reorderLast")}</button>}
              <button className="btn border border-white/20 text-white hover:bg-white/10" onClick={logout}><LogOut size={16} className="rtl:rotate-180" /> {t("logout")}</button>
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto -mt-6 max-w-6xl px-4">
        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi icon={ShoppingBag} label={t("kOrders")} value={st.orders || 0} sub={`${st.inProgress || 0} ${t("kInProgress")}`} />
          <Kpi icon={Wallet} label={t("kYear")} value={t.money(st.spentYear)} sub={`${t.money(st.spent)} ${t("kTotal")}`} />
          <Kpi icon={Truck} label={t("kDue")} value={t.money(st.due)} sub={t("kDueSub")} />
          <Kpi icon={FileText} label={t("kQuotes")} value={st.quotes || 0} sub={t("kQuotesSub")} />
        </div>
        <div className="mb-5 flex flex-wrap gap-x-1 border-b border-ink-200">
          {TABS.map(([k, l, n]) => (
            <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-3 text-sm font-semibold ${tab === k ? "border-brand-500 text-ink-900" : "border-transparent text-slate-500 hover:text-ink-900"}`}>
              {l}{n !== undefined && <span className={`ms-2 px-1.5 py-0.5 text-xs ${tab === k ? "bg-brand-500 text-white" : "bg-white"}`}>{n}</span>}
            </button>
          ))}
        </div>

        {tab === "home" && (data.favorites.length === 0 ? (
          <div className="card p-10 text-center"><Package className="mx-auto text-slate-300" size={40} /><p className="mt-2 text-slate-500">{t("favEmpty")}</p><Link href="/produits" className="btn-primary mt-4">{t("seeCatalog")}</Link></div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.favorites.map((f) => {
              const p = products.find((x) => x._id === f.product);
              return (
                <div key={f.product} className="card flex flex-col p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p?.image ? <img src={p.image} alt="" className="mb-3 h-32 w-full object-contain" /> : <div className="mb-3 flex h-32 items-center justify-center bg-ink-50"><Package className="text-slate-300" /></div>}
                  <p className="font-semibold leading-tight text-ink-900"><bdi>{f.name}</bdi></p>
                  <p className="mt-1 text-xs text-slate-500">{t("orderedTimes", { n: f.times })} · {t("lastBuy")} {t.date(f.last)}</p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <b className="text-brand-600">{p ? t.money(p.price) : "—"}</b>
                    <button className="btn-primary btn-sm" disabled={!p || p.stock <= 0} onClick={() => addToCart(f.product) && toast(t("added"))}><ShoppingCart size={14} /> {p?.stock > 0 ? t("buyAgain") : t("unavailable")}</button>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {tab === "orders" && <Orders orders={orders} onOpen={setOpenOrder} />}

        {tab === "quotes" && (
          <div className="card overflow-x-auto">
            {quotes.length === 0 ? <p className="p-10 text-center text-slate-500">{t("noQuotes")} <Link href="/contact" className="font-semibold text-brand-600">{t("askQuote")}</Link></p> : (
              <table className="table">
                <thead><tr><th className="!text-start">{t("num")}</th><th className="!text-start">{t("date")}</th><th className="!text-start">{t("validUntil")}</th><th className="!text-start">{t("status")}</th><th className="!text-end">{t("amount")}</th></tr></thead>
                <tbody>{quotes.map((q) => (
                  <tr key={q._id} className="cursor-pointer" onClick={() => setOpenQuote(q)}>
                    <td className="font-mono text-xs font-bold text-brand-700">{q.number}</td><td>{t.date(q.createdAt)}</td><td>{t.date(q.validUntil)}</td>
                    <td><Badge c={QUOTE_C[q.status]}>{t.status("quote", q.status)}</Badge></td><td className="text-end font-bold">{t.money(q.total)}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        )}

        {tab === "info" && <InfoForm u={u} c={c} onSaved={reload} />}
      </div>
      {openOrder && <OrderModal order={openOrder} onClose={() => setOpenOrder(null)} />}
      {openQuote && <QuoteModal quote={openQuote} onClose={() => setOpenQuote(null)} onChange={() => { reloadQ(); reload(); }} />}
    </div>
  );
}

function Orders({ orders, onOpen }) {
  const { t } = useLang();
  const [f, setF] = useState("all");
  const list = orders.filter((o) => f === "all" || (f === "done" ? o.status === "livree" : !["livree", "annulee", "echec"].includes(o.status)));
  return (
    <div>
      <div className="mb-3 flex gap-2">
        {[["all", t("all")], ["open", t("inProgress")], ["done", t("delivered")]].map(([k, l]) => (
          <button key={k} onClick={() => setF(k)} className={`px-3 py-1.5 text-sm font-semibold ${f === k ? "bg-ink-900 text-white" : "bg-white text-slate-600"}`}>{l}</button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        {list.length === 0 ? <p className="p-10 text-center text-slate-500">{t("noOrders")}</p> : (
          <table className="table">
            <thead><tr><th className="!text-start">{t("num")}</th><th className="!text-start">{t("date")}</th><th className="!text-start">{t("status")}</th><th className="!text-start">{t("payment")}</th><th className="!text-end">{t("total")}</th><th></th></tr></thead>
            <tbody>{list.map((o) => (
              <tr key={o._id} className="cursor-pointer" onClick={() => onOpen(o)}>
                <td className="font-mono text-xs font-bold text-brand-700">{o.number}</td>
                <td>{t.date(o.createdAt)}</td>
                <td><Badge c={ORDER_C[o.status]}>{t.status("order", o.status)}</Badge></td>
                <td><Badge c={PAY_C[o.paymentStatus]}>{t.status("payment", o.paymentStatus)}</Badge></td>
                <td className="text-end font-bold">{t.money(o.total)}</td>
                <td className="text-end"><a href={`/facture/${o._id}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="btn-ghost btn-sm"><Printer size={14} /> {t("invoice")}</a></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function Sheet({ title, onClose, children, footer }) {
  const { t } = useLang();
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card my-8 w-full max-w-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-xl font-bold uppercase text-ink-900">{title}</h2>
          <button onClick={onClose} aria-label={t("close")} className="p-1 text-slate-400 hover:text-ink-900"><X size={20} /></button>
        </div>
        <div className="space-y-5 p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

function Lines({ doc }) {
  const { t } = useLang();
  return (
    <>
      <table className="table">
        <thead><tr><th className="!text-start">{t("product")}</th><th className="!text-end">{t("qty")}</th><th className="!text-end">{t("unitPrice")}</th><th className="!text-end">{t("total")}</th></tr></thead>
        <tbody>{doc.items.map((i, k) => <tr key={k}><td><bdi>{i.name}</bdi></td><td className="text-end">{i.qty}</td><td className="text-end">{t.money(i.unitPrice)}</td><td className="text-end font-semibold">{t.money(i.total)}</td></tr>)}</tbody>
      </table>
      <div className="ms-auto w-72 space-y-1 text-sm">
        <div className="flex justify-between"><span>{t("subtotal")}</span><span>{t.money(doc.subtotal)}</span></div>
        {doc.discount > 0 && <div className="flex justify-between text-green-700"><span>{t("discount")}{doc.promoCode ? ` (${doc.promoCode})` : ""}</span><span>- {t.money(doc.discount)}</span></div>}
        <div className="flex justify-between"><span>{t("delivery")}</span><span>{doc.deliveryFee ? t.money(doc.deliveryFee) : t("free")}</span></div>
        <div className="flex justify-between border-t pt-2 text-lg font-bold"><span>{t("total")}</span><span className="text-brand-600">{t.money(doc.total)}</span></div>
      </div>
    </>
  );
}

function OrderModal({ order: o, onClose }) {
  const { t } = useLang();
  const idx = STEPS.indexOf(o.status);
  const at = (s) => o.history?.find((h) => h.status === s)?.at;
  const rest = o.total - (o.amountPaid || 0);
  return (
    <Sheet title={o.number} onClose={onClose} footer={<a href={`/facture/${o._id}`} target="_blank" rel="noreferrer" className="btn-dark"><Printer size={16} /> {t("invoice")}</a>}>
      <div>
        <p className="label mb-3">{t("tracking")}</p>
        {["annulee", "echec"].includes(o.status) ? <Badge c={ORDER_C[o.status]}>{t.status("order", o.status)}</Badge> : (
          <ol className="grid grid-cols-5 gap-1">
            {STEPS.map((s, i) => (
              <li key={s} className="text-center">
                <span className={`mx-auto flex h-8 w-8 items-center justify-center ${i <= idx ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-300"}`}>{i <= idx ? <CheckCircle2 size={16} /> : <Circle size={12} />}</span>
                <span className={`mt-1 block h-1 ${i < idx ? "bg-brand-500" : "bg-slate-100"}`} />
                <p className={`mt-1 text-[11px] font-semibold ${i <= idx ? "text-ink-900" : "text-slate-400"}`}>{t.status("order", s)}</p>
                {at(s) && <p className="text-[10px] text-slate-400">{t.date(at(s))}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>
      <p className="flex items-start gap-1 text-sm text-slate-600"><MapPin size={15} className="mt-0.5 shrink-0" /> <span>{t("deliveryAddress")} : {o.address}, {t.city(o.city)}</span></p>
      <Lines doc={o} />
      {rest > 0.001 && <p className="bg-red-50 p-3 text-sm text-red-700">{t("remaining")} : <b>{t.money(rest)}</b></p>}
    </Sheet>
  );
}

function QuoteModal({ quote: q, onClose, onChange }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const answer = async (status) => {
    let note;
    if (status === "refuse") { note = prompt(t("refuseWhy")); if (note === null) return; }
    setBusy(true);
    try { await api(`/api/quotes/${q._id}`, { method: "PATCH", body: { status, note } }); toast(status === "accepte" ? t("acceptedMsg") : t("refusedMsg")); onChange(); onClose(); }
    catch (e) { toast(t.error(e.message), "error"); } finally { setBusy(false); }
  };
  return (
    <Sheet title={`${t("quote")} ${q.number}`} onClose={onClose} footer={<>
      <a href={`/devis/${q._id}`} target="_blank" rel="noreferrer" className="btn-ghost"><Printer size={16} /> {t("print")}</a>
      {q.status === "envoye" && <>
        <button className="btn-ghost text-red-600" disabled={busy} onClick={() => answer("refuse")}>{t("refuse")}</button>
        <button className="btn-success" disabled={busy} onClick={() => answer("accepte")}>{busy ? <Spinner /> : <CheckCircle2 size={16} />} {t("accept")}</button>
      </>}
    </>}>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Badge c={QUOTE_C[q.status]}>{t.status("quote", q.status)}</Badge>
        <span className="text-slate-500">{t("validUntil")} <b>{t.date(q.validUntil)}</b></span>
      </div>
      {q.commercial?.name && <p className="text-sm text-slate-600">{t("yourContact")} : <b>{q.commercial.name}</b></p>}
      <Lines doc={q} />
    </Sheet>
  );
}

function InfoForm({ u, c, onSaved }) {
  const { t } = useLang();
  const { toast } = useToast();
  const [f, setF] = useState({ name: c.name || u.name, phone: c.phone || u.phone || "", company: c.company || "", taxId: c.taxId || "", address: c.address || "", city: c.city || "Tunis" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const L = ({ label, children, className = "" }) => <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>;
  const save = async (e) => {
    e.preventDefault(); setBusy("info");
    try { await api("/api/account", { method: "PUT", body: f }); toast(t("saved")); onSaved(); } catch (err) { toast(t.error(err.message), "error"); } finally { setBusy(""); }
  };
  const savePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast(t("pwMismatch"), "error");
    setBusy("pw");
    try { await api("/api/auth/me", { method: "PUT", body: pw }); toast(t("pwChanged")); setPw({ currentPassword: "", newPassword: "", confirm: "" }); } catch (err) { toast(t.error(err.message), "error"); } finally { setBusy(""); }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <form onSubmit={save} className="card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="font-bold text-ink-900 sm:col-span-2">{t("infoTitle")}</h2>
        {L({ label: t("fullName"), children: <input className="input" value={f.name} onChange={set("name")} required /> })}
        {L({ label: t("phone"), children: <input className="input" dir="ltr" value={f.phone} onChange={set("phone")} required /> })}
        {L({ label: t("companyOpt"), children: <input className="input" value={f.company} onChange={set("company")} /> })}
        {L({ label: t("taxId"), children: <input className="input" dir="ltr" value={f.taxId} onChange={set("taxId")} /> })}
        {L({ label: t("address"), className: "sm:col-span-2", children: <input className="input" value={f.address} onChange={set("address")} /> })}
        {L({ label: t("city"), children: <select className="input" value={f.city} onChange={set("city")}>{CITIES.map((x) => <option key={x} value={x}>{t.city(x)}</option>)}</select> })}
        <div className="flex items-end justify-end"><button className="btn-primary" disabled={busy === "info"}>{busy === "info" ? <Spinner /> : <Save size={16} />} {t("save")}</button></div>
        <p className="flex flex-wrap items-center gap-4 text-xs text-slate-500 sm:col-span-2"><span className="flex items-center gap-1"><Phone size={12} /> {t("usedByDriver")}</span><span className="flex items-center gap-1"><MapPin size={12} /> {t("prefilled")}</span></p>
      </form>
      <form onSubmit={savePw} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 font-bold text-ink-900"><Lock size={16} /> {t("pwTitle")}</h2>
        {L({ label: t("currentPw"), children: <input type="password" dir="ltr" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /> })}
        {L({ label: t("newPw"), children: <input type="password" dir="ltr" className="input" minLength={6} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /> })}
        {L({ label: t("confirm"), children: <input type="password" dir="ltr" className="input" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required /> })}
        <button className="btn-dark w-full" disabled={busy === "pw"}>{busy === "pw" && <Spinner />} {t("changePw")}</button>
      </form>
    </div>
  );
}
