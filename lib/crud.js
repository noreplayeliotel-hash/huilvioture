import { route, ok, body, fail, escapeRegex } from "./api";

/**
 * Fabrique des handlers REST pour une collection.
 * opts: { roles, readRoles, search: [champs], populate, sort, fields: [champs modifiables],
 *         scope(session, query) -> filtre, before(data, session, existing) -> data, publicRead }
 */
export function collection(Model, opts) {
  const {
    roles = ["admin"],
    readRoles = roles,
    search = ["name"],
    populate = "",
    sort = { createdAt: -1 },
    fields,
    scope,
    before,
    filters = [],
  } = opts;

  const GET = route(
    async ({ session, query }) => {
      const q = { ...(scope ? scope(session, query) : {}) };
      if (query.q) q.$or = search.map((f) => ({ [f]: { $regex: escapeRegex(query.q), $options: "i" } }));
      for (const f of filters) if (query[f] !== undefined && query[f] !== "") q[f] = query[f] === "true" ? true : query[f] === "false" ? false : query[f];
      if (query.from || query.to) {
        const dateField = opts.dateField || "createdAt";
        q[dateField] = {};
        if (query.from) q[dateField].$gte = new Date(query.from + "T00:00:00");
        if (query.to) q[dateField].$lt = new Date(new Date(query.to + "T00:00:00").getTime() + 86400000);
      }
      const limit = Math.min(parseInt(query.limit || "500", 10), 2000);
      const items = await Model.find(q).populate(populate).sort(sort).limit(limit).lean();
      return ok({ items });
    },
    { roles: readRoles }
  );

  const POST = route(
    async ({ req, session }) => {
      let data = clean(await body(req), fields);
      if (before) data = await before(data, session, null);
      const doc = await Model.create(data);
      return ok({ item: doc }, 201);
    },
    { roles }
  );

  return { GET, POST };
}

export function item(Model, opts) {
  const { roles = ["admin"], readRoles = roles, populate = "", fields, before, canAccess, onDelete } = opts;

  const load = async (id, session) => {
    const doc = await Model.findById(id);
    if (!doc) fail(404, "Introuvable");
    if (canAccess && !canAccess(doc, session)) fail(403, "Accès refusé");
    return doc;
  };

  const GET = route(
    async ({ params, session }) => {
      await load(params.id, session);
      const doc = await Model.findById(params.id).populate(populate).lean();
      return ok({ item: doc });
    },
    { roles: readRoles }
  );

  const PUT = route(
    async ({ req, params, session }) => {
      const doc = await load(params.id, session);
      let data = clean(await body(req), fields);
      if (before) data = await before(data, session, doc);
      Object.assign(doc, data);
      await doc.save();
      return ok({ item: doc });
    },
    { roles }
  );

  const DELETE = route(
    async ({ params, session }) => {
      const doc = await load(params.id, session);
      if (onDelete) await onDelete(doc, session);
      await doc.deleteOne();
      return ok({ ok: true });
    },
    { roles }
  );

  return { GET, PUT, DELETE };
}

function clean(data, fields) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (fields && !fields.includes(k)) continue;
    if (k === "_id" || k === "createdAt" || k === "updatedAt" || k === "__v") continue;
    out[k] = v === "" ? null : v;
  }
  return out;
}
