// Checks the daily menu in src/daily.js. Usage: node tools/dailytest.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const box = { window: {} };
vm.createContext(box);
for (const f of ["menu.js", "catalog.js", "daily.js"]) vm.runInContext(readFileSync(join(src, f), "utf8"), box, { filename: f });
const { SEREN_DAILY: D, SEREN_CATALOG: catalog, SEREN_MENU: menu } = box.window;

// the day follows India's date, at midnight in India
assert.equal(D.dayIndex(Date.parse("2026-12-24T18:29:59Z")), 3, "11:59 pm Thursday in India");
assert.equal(D.dayIndex(Date.parse("2026-12-24T18:30:00Z")), 4, "midnight: Friday in India");
assert.equal(D.dayIndex(Date.parse("2026-12-27T12:00:00Z")), 6, "Sunday");
assert.equal(D.dayIndex(Date.parse("2026-12-27T18:30:00Z")), 0, "Sunday rolls over to Monday");
assert.equal(D.msToMidnight(Date.parse("2026-12-24T18:29:00Z")), 60000);

// every item: a price, a run of days without a gap, and a real product behind its id
const ids = new Set(catalog.map((c) => c.id));
const names = new Set();
for (const it of D.items) {
  assert(Number.isInteger(it.price) && it.price > 0, `${it.name}: price`);
  assert(!names.has(it.name), `${it.name} is listed twice`);
  names.add(it.name);
  if (it.id) assert(ids.has(it.id), `${it.name}: no product "${it.id}"`);
  const starts = it.on.filter((on, d) => on && !it.on[(d + 6) % 7]).length;
  assert(it.on.every(Boolean) || starts === 1, `${it.name}: its days should be next to each other`);
}
for (const id of Object.keys(D.PRICES)) {
  assert(ids.has(id), `price for unknown product "${id}"`);
  assert(!D.items.some((it) => it.id === id), `${id} has two prices`);
}
// "Contains …" belongs to a real dish, and nothing claims to be sugar-free (the gelato has milk sugar and sugar in it)
const every = new Set([...ids, ...D.items.map((it) => it.oid)]);
for (const id of Object.keys(box.window.SEREN_CONTAINS)) assert(every.has(id), `SEREN_CONTAINS names an unknown dish: ${id}`);
assert(![...catalog, ...D.items].some((it) => /sugar[- ]?free/i.test(it.name)), "no sugar-free claims");
assert.equal(D.items.find((it) => /Arancini/.test(it.name)).veg, false, "arancini has egg: not the green mark");
// sizes: every gelato and sorbet flavour (not the bars) in Small, Medium and Large, dearer as they grow; three also as a Family tub
const flavours = catalog.filter((c) => c.category === "gelato" && !c.id.startsWith("gelato-bar-")).map((c) => c.id);
assert.deepEqual(Object.keys(D.SIZES).sort(), [...flavours].sort(), "sizes for exactly the gelato and sorbet flavours");
for (const [id, list] of Object.entries(D.SIZES)) {
  assert(list.length === 3 || list.length === 4, `${id}: three sizes, or four with the tub`);
  assert(list.every((r, n) => Number.isInteger(r) && r > (list[n - 1] || 0)), `${id}: prices should grow with the size`);
  assert.equal(D.priceOf(id), list[0], `${id}: starts at the Small price`);
  assert.equal(D.sizesOf(id).map((s) => s.price).join(), list.join(), `${id}: the sizes shown`);
  assert(!Object.hasOwn(D.PRICES, id), `${id} has a price outside SIZES too`);
}
assert.equal(Object.values(D.SIZES).filter((l) => l.length === 4).length, 3, "Family tubs: Pistachio, Mango & Cream Cheese, Filter Coffee");
// the lists without cards go by name, so each name must be a priced item of the plan
for (const it of menu.kitchen.flatMap((g) => g.items)) assert(D.kitchenPrice(it.name) !== null, `"${it.name}" in the menu.js lists is not in the daily plan`);

// the final menu of 26 Dec 2026: every item is on it, and nothing from before is left
const FINAL = `bomb-tiramisu bomb-chocolate bomb-cheesecake bomb-vanilla bomb-hazelnut bomb-strawberry
  cookie-biscoff cookie-seasalt cookie-brownie cookie-triple cookie-hazelnut cookie-matcha
  fruit-pear fruit-banana fruit-blueberry fruit-coffee fruit-coconut fruit-mango fruit-almond fruit-raspberry fruit-cocoa fruit-peanut
  choux-almond choux-matcha ent-hazelnut ent-blossom ent-whitebiscoff ent-tiramisu ent-honore log-kaapi log-chocolat cake-marble cake-hazelnut cake-butter
  croissant-butter croissant-almond croissant-chocolat croissant-suisse madeleine-doree madeleine-pistachio madeleine-chocolate
  fleurs-vanilla fleurs-pistachio fleurs-chocolate toast-hazelnut toast-strawberry toast-classic trifle-hazelnut trifle-caramel trifle-white trifle-cookies
  sando-chicken sando-mushroom slab-garlic slab-pepper slab-paneer slab-veg truffle-classic truffle-praline
  bonbon-caramel bonbon-almond bonbon-coconut bonbon-hazelnut bonbon-coffee`.split(/\s+/);
const cards = catalog.filter((c) => c.category !== "gelato").map((c) => c.id);
assert.deepEqual([...cards].sort(), [...FINAL].sort(), "the cards are not the final menu");
assert.deepEqual(Object.values(menu.gelato).map((l) => l.length), [15, 8, 5, 5], "gelato: 15 signature, 8 classic, 5 sorbets, 5 bars");
const extras = D.orderData().items.map((i) => i.name);
assert.equal(extras.length, 21, `items without a card: ${extras.join(", ")}`);
for (const c of catalog) assert(D.onMenu(c.id), `${c.id} has no price and is not marked "ask us"`);

D.DAY_NAMES.forEach((day, d) => {
  const list = D.menuFor(d).flatMap((g) => g.items);
  assert(list.length > 0, `${day} is empty`);
  assert(list.some((it) => it.name === D.THEMES[d].pick), `${day}: the pick "${D.THEMES[d].pick}" isn't on that day`);
  console.log(`${day}: ${list.length} items, ${list.filter((i) => i.stage === "new").length} new, ${list.filter((i) => i.stage === "last").length} on their last day`);
});
const unpriced = catalog.filter((c) => D.priceOf(c.id) === null).map((c) => c.name);
console.log(`No price yet: ${unpriced.join(", ") || "none"}`);
console.log("daily menu OK");
