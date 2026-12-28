/* "Today's menu": on the website (…/#today) and on the phone menu the shop's NFC tags and QR codes open (menu.html).
   Shows India's current day, moves on by itself at midnight, and lets guests look at the other days. */
(function () {
  "use strict";
  const D = window.SEREN_DAILY;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;
  const img = (name) => `img/${name}.webp`;
  const CAT = new Map(window.SEREN_CATALOG.map((c) => [c.id, c]));
  const STAGE = { new: "New today", last: "Last day this week" };
  let today = D.dayIndex();
  let shown = today;

  const mark = (veg) => (veg === undefined ? "" : `<span class="mark ${veg ? "veg" : "non"}" role="img" aria-label="${veg ? "Vegetarian" : "Non-vegetarian"}"></span>`);

  // Once the order system is on, its price and sold-out state win for the products it knows.
  function live(it) {
    const shop = window.SEREN_SHOP;
    const p = shop ? shop.prices[it.oid] : null;
    if (!p) return { price: it.price, soldOut: false };
    return { price: p.price / 100, soldOut: shown === today && (!p.available || p.left === 0) };
  }

  function row(it) {
    const { price, soldOut } = live(it);
    const tag = soldOut ? "Sold out today" : shown === today ? STAGE[it.stage] : "";
    const card = it.id && CAT.get(it.id);
    const pic = it.pic || (card && card.img);
    const src = pic && `t-${pic}`; // the small copy
    return `<li class="${soldOut ? "out" : ""}">${src ? window.SEREN_INSIDE.thumb(pic, it.name, it.note, `<img class="td-pic" src="${esc(img(src))}" alt="" width="60" height="60" loading="lazy">`) : ""}
      <span class="td-n">${mark(it.veg)}<span><b>${esc(it.name)}</b>${it.note ? `<small>${esc(it.note)}</small>` : ""}${window.serenContains(it.oid) ? `<small class="has">${esc(window.serenContains(it.oid))}</small>` : ""}${window.SEREN_SIZES.strip(it.id)}${tag ? `<em class="${soldOut ? "sold" : it.stage}">${esc(tag)}</em>` : ""}</span></span>
      <span class="td-p">${it.id && D.sizeGroup(it.id) ? "" : esc(rupees(price))}${shown === today && window.SEREN_ORDER ? window.SEREN_ORDER.slot(it.oid) : ""}</span></li>`;
  }

  function render() {
    const theme = D.THEMES[shown];
    $("#todayTitle").textContent = shown === today ? "Today's menu" : `${D.DAY_NAMES[shown]}'s menu`;
    $("#todayTheme").textContent = theme.title;
    $("#todayPick").innerHTML = `<span>Pick of the day</span> <b>${esc(theme.pick)}</b>`;
    document.querySelectorAll("#todayDays button").forEach((b) => {
      const d = Number(b.dataset.day);
      b.setAttribute("aria-pressed", String(d === shown));
      b.classList.toggle("is-today", d === today);
    });
    $("#todayList").innerHTML = D.menuFor(shown).map((g) => `<div class="td-g"><h3>${esc(g.group)}</h3>${g.items.some((it) => it.id && D.sizeGroup(it.id)) ? window.SEREN_SIZES.note() : ""}<ul>${g.items.map(row).join("")}</ul></div>`).join("");
    $("#todayPick").dataset.pick = theme.pick;
    document.dispatchEvent(new CustomEvent("seren:today"));
    // the list's height changes, so the scroll animations below it must be measured again
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function newDay() {
    const now = D.dayIndex();
    if (now === today) return;
    const following = shown === today; // someone reading another day keeps it
    today = now;
    if (following) shown = today;
    render();
    if (window.SEREN_BOX) window.SEREN_BOX.refreshDays(); // the phone menu has no order box
  }
  // Phones pause timers while locked, so the day is checked again whenever the page comes back.
  function waitForMidnight() { setTimeout(() => { newDay(); waitForMidnight(); }, D.msToMidnight() + 1000); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) newDay(); });
  window.addEventListener("pageshow", newDay);

  $("#todayDays").innerHTML = D.DAYS.map((d, i) => `<button type="button" data-day="${i}" aria-label="${D.DAY_NAMES[i]}">${d}</button>`).join("");
  $("#todayDays").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-day]");
    if (b) { shown = Number(b.dataset.day); render(); }
  });
  document.addEventListener("seren:shop", render);
  render();
  waitForMidnight();

  // Opened from a tag: the sections above were just filled in, so go to the menu again now.
  if (location.hash === "#today") $("#today").scrollIntoView();
})();
