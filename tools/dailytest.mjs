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
const kitchen = new Set(menu.kitchen.flatMap((g) => g.items.map((i) => i.name)));
for (const n of Object.keys(D.KITCHEN_PRICES)) assert(kitchen.has(n), `price for unknown kitchen dish "${n}"`);

D.DAY_NAMES.forEach((day, d) => {
  const list = D.menuFor(d).flatMap((g) => g.items);
  assert(list.length > 0, `${day} is empty`);
  assert(list.some((it) => it.name === D.THEMES[d].pick), `${day}: the pick "${D.THEMES[d].pick}" isn't on that day`);
  console.log(`${day}: ${list.length} items, ${list.filter((i) => i.stage === "new").length} new, ${list.filter((i) => i.stage === "last").length} on their last day`);
});
const unpriced = catalog.filter((c) => D.priceOf(c.id) === null).map((c) => c.name);
console.log(`No price yet: ${unpriced.join(", ") || "none"}`);
console.log("daily menu OK");
