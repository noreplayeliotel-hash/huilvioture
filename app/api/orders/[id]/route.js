import { route, ok, body, fail } from "@/lib/api";
import { Order, User } from "@/models";
import { changeStatus, addPayment, orderScope } from "@/lib/orders";

async function load(id, session) {
  const scope = await orderScope(session);
  const o = await Order.findOne({ _id: id, ...scope });
  if (!o) fail(404, "Commande introuvable");
  return o;
}

export const GET = route(async ({ params, session }) => {
  await load(params.id, session);
  const item = await Order.findById(params.id)
    .populate("livreur", "name phone vehicle")
    .populate("commercial", "name phone")
    .populate("customer")
    .lean();
  return ok({ item });
}, { roles: ["admin", "commercial", "livreur", "magasinier", "client"] });

export const PATCH = route(async ({ req, params, session }) => {
  const order = await load(params.id, session);
  const d = await body(req);

  if (session.role === "client") {
    if (d.status !== "annulee" || order.status !== "en_attente") fail(403, "Seules les commandes en attente peuvent être annulées");
  }

  // Assignation livreur / planification (admin)
  if (session.role === "admin") {
    if (d.livreur !== undefined) {
      if (d.livreur) {
        const l = await User.findOne({ _id: d.livreur, role: "livreur", active: true });
        if (!l) fail(400, "Livreur invalide");
        order.livreur = l._id;
        order.history.push({ status: order.status, note: `Assignée au livreur ${l.name}`, by: session.id, byName: session.name });
        if (order.status === "en_attente") order.status = "confirmee";
      } else order.livreur = null;
    }
    if (d.commercial !== undefined) order.commercial = d.commercial || null;
    for (const f of ["deliveryDate", "notes", "address", "city", "customerPhone"]) if (d[f] !== undefined) order[f] = d[f] || null;
    await order.save();
  }
  if (d.deliveryNote !== undefined && ["admin", "livreur"].includes(session.role)) {
    order.deliveryNote = d.deliveryNote;
    await order.save();
  }

  // Préparation en entrepôt (magasinier / admin)
  if (d.prepare && ["admin", "magasinier"].includes(session.role)) {
    if (d.prepare === "start") await changeStatus(order, "en_preparation", session, "Préparation commencée");
    else if (d.prepare === "done") {
      if (!["confirmee", "en_preparation"].includes(order.status)) fail(400, "Commande non préparable dans son état actuel");
      if (order.status === "confirmee") await changeStatus(order, "en_preparation", session, "Préparation commencée");
      order.preparedAt = new Date();
      order.preparedBy = session.id;
      order.preparedByName = session.name;
      order.history.push({ status: order.status, note: "Commande préparée, prête pour la livraison", by: session.id, byName: session.name });
      await order.save();
    } else if (d.prepare === "undo") {
      order.preparedAt = undefined;
      order.preparedBy = undefined;
      order.preparedByName = undefined;
      await order.save();
    }
  }

  if (d.status) await changeStatus(order, d.status, session, d.note);

  // Encaissement à la livraison
  if (d.collect && Number(d.collect.amount) > 0 && ["admin", "livreur"].includes(session.role)) {
    await addPayment(order, d.collect, session);
  }
  return ok({ item: order });
}, { roles: ["admin", "commercial", "livreur", "magasinier", "client"] });

export const DELETE = route(async ({ params, session }) => {
  const o = await load(params.id, session);
  if (o.status !== "annulee") fail(400, "Annulez la commande avant de la supprimer (le stock sera restitué)");
  await o.deleteOne();
  return ok({ ok: true });
}, { roles: ["admin"] });
