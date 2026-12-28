/* Gelato and sorbet sizes: the little row of sizes with their prices, on the website's cards and in the menu lists.
   The sizes and prices themselves are in daily.js (SIZES); once the order system is on, the dashboard's prices win. */
window.SEREN_SIZES = (function () {
  "use strict";
  const D = window.SEREN_DAILY;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inner = (list) => list.map((s) => `<span><small>${esc(s.name)}</small><b>₹${s.price.toLocaleString("en-IN")}</b></span>`).join("");
  const strip = (id) => { const list = id && D.sizesOf(id, window.SEREN_SHOP); return list ? `<span class="sizes" data-sizes="${esc(id)}">${inner(list)}</span>` : ""; };
  const note = () => `<p class="size-note">${esc(D.LARGE_NOTE)}</p>`;
  document.addEventListener("seren:shop", () => document.querySelectorAll("[data-sizes]").forEach((el) => { el.innerHTML = inner(D.sizesOf(el.dataset.sizes, window.SEREN_SHOP)); }));
  return { strip, note };
})();
