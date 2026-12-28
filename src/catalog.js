/* Every product a customer can put in the box, built from SEREN_MENU.
   The website and the order backend both read this list, so ids and names always match.
   Prices are not here: the owner sets them in the dashboard. */
(function (root) {
  "use strict";
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function buildCatalog(menu) {
    const out = [];
    const add = (category, id, name, img, veg) => out.push({ id, name, category, img: img || null, veg: veg === undefined ? null : veg });
    menu.bomboloni.forEach((b) => add("bomboloni", b.id, b.name, b.img));
    menu.cookies.forEach((c) => add("cookies", c.id, `${c.name} cookie`, c.img));
    menu.fruit.forEach((f) => add("fruit", f.id, `${f.name} illusory fruit`, f.img));
    menu.entremets.forEach((e) => add("entremets", e.id, e.name, e.img));
    menu.pastry.forEach((p) => add(/^trifle-/.test(p.id) ? "trifles" : /^cake-/.test(p.id) ? "cakes" : "pastry", p.id, p.name, p.img));
    const GELATO = { signature: "gelato", classic: "gelato", sorbet: "sorbet", bar: "gelato bar" };
    Object.entries(GELATO).forEach(([kind, word]) =>
      menu.gelato[kind].forEach(([name, , , img]) => add("gelato", `gelato-${kind}-${slug(name)}`, /^sorbetto/i.test(name) ? name : `${name} ${word}`, img)));
    menu.chocolates.bonbons.forEach((b) => add("chocolates", b.id, `${b.name} bonbon`, b.img));
    menu.chocolates.truffles.forEach((t) => add("chocolates", t.id, t.name, t.img));
    menu.focaccia.forEach((s) => add("focaccia", s.id, s.sando ? s.name : `${s.name} slab`, s.img, s.veg));
    return out;
  }

  const CATEGORIES = {
    bomboloni: "Bomboloni", cookies: "Cookies", fruit: "Illusory fruit", entremets: "Entremets",
    pastry: "Pastry", cakes: "Cakes", trifles: "Trifles", gelato: "Gelato & sorbet", chocolates: "Chocolates", focaccia: "Focaccia slabs",
  };

  root.SEREN_CATEGORIES = CATEGORIES;
  root.SEREN_CATALOG = buildCatalog(root.SEREN_MENU);
  // "Contains cashew": what a dish has in it that its name doesn't say (SEREN_CONTAINS in menu.js), or ""
  root.serenContains = (id) => { const all = root.SEREN_CONTAINS || {}; return Object.prototype.hasOwnProperty.call(all, id) ? `Contains ${all[id]}` : ""; };
  root.serenGelatoId = (kind, name) => `gelato-${kind}-${slug(name)}`;
})(typeof window !== "undefined" ? window : globalThis);
