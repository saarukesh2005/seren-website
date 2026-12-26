/* The phone menu (menu.html), opened by the shop's QR codes and NFC tags.
   The "Today" tab is filled by today.js. This file adds the picture of the day's pick and the "Full menu" tab:
   every priced product of the website, the drinks, trifles, pizzas and kitchen dishes, and when each one is on. */
(function () {
  "use strict";
  const D = window.SEREN_DAILY;
  const M = window.SEREN_MENU;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CAT = new Map(window.SEREN_CATALOG.map((c) => [c.id, c]));
  const DESC = new Map([M.bomboloni, M.cookies, M.fruit, M.pastry, M.focaccia, M.chocolates.truffles, M.chocolates.bonbons].flat().map((p) => [p.id, p.desc]));
  M.entremets.forEach((e) => DESC.set(e.id, e.kicker));
  const pictureOf = (it) => it.pic || (CAT.get(it.id) || {}).img;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- everything, in sections ---------- */
  const fromCatalog = (category, keep = () => true) => window.SEREN_CATALOG
    .filter((c) => c.category === category && D.priceOf(c.id) !== null && keep(c))
    .map((c) => ({ id: c.id, name: c.name.replace(/ (illusory fruit|gelato bar|gelato|sorbet|cookie|bonbon|slab)$/, ""), desc: DESC.get(c.id), price: D.priceOf(c.id), pic: c.img, veg: c.veg }));
  const fromPlan = (group) => D.items.filter((it) => it.group === group && !it.id).map((it) => ({ oid: it.oid, name: it.name, desc: it.note, price: it.price, pic: it.pic, veg: it.veg, on: it.on }));
  const kitchen = M.kitchen.flatMap((g) => g.items).filter((it) => D.kitchenPrice(it.name) !== null)
    .map((it) => ({ name: it.name, price: D.kitchenPrice(it.name), pic: it.thumb || it.img, veg: it.veg, ask: true }));
  const savoury = fromPlan("Savoury");
  const inPlan = new Set(savoury.map((it) => it.pic)); // arancini are in the daily plan and in the kitchen list
  const SECTIONS = [
    ["Illusory fruit", fromCatalog("fruit")],
    ["Entremets", fromCatalog("entremets")],
    ["Pastry", fromCatalog("pastry")],
    ["Bomboloni", fromCatalog("bomboloni")],
    ["Cookies", fromCatalog("cookies")],
    ["Trifles", fromPlan("Trifles & warm desserts")],
    ["Gelato", fromCatalog("gelato", (c) => !/^gelato-(bar|sorbet)-/.test(c.id))],
    ["Sorbet", fromCatalog("gelato", (c) => c.id.startsWith("gelato-sorbet-"))],
    ["Gelato bars", fromCatalog("gelato", (c) => c.id.startsWith("gelato-bar-"))],
    ["Chocolates", [...fromPlan("Chocolates"), ...fromCatalog("chocolates")]],
    ["Focaccia", fromCatalog("focaccia")],
    ["Pizza", fromPlan("Pizza")],
    ["Kitchen", [...savoury, ...kitchen.filter((it) => !inPlan.has(it.pic))]],
    ["Hot chocolate", fromPlan("Hot chocolate")],
    ["Cold drinks", fromPlan("Cold drinks")],
  ].filter(([, items]) => items.length);

  function whenOn(it, day) {
    const sold = window.SEREN_SHOP && window.SEREN_SHOP.prices[it.id || it.oid];
    if (sold && (!sold.available || sold.left === 0)) return { label: "Sold out today", rank: 2 };
    if (it.ask) return { label: "Ask us today", rank: 1 };
    const next = it.on ? [0, 1, 2, 3, 4, 5, 6].find((n) => it.on[(day + n) % 7]) : undefined;
    const w = it.id ? D.when(it.id, day) : { today: next === 0, next: (day + next) % 7 };
    if (!w && /^(truffle|bonbon|slab)-/.test(it.id)) return { label: "Ask us today", rank: 1 }; // not part of the daily plan
    if (!w) return { label: "Resting this week", rank: 3 };
    return w.today ? { label: "On today's menu", rank: 0 } : { label: `Back on ${D.DAY_NAMES[w.next]}`, rank: 2 };
  }

  const slug = (s) => `m-${s.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  const mark = (veg) => (veg === undefined || veg === null ? "" : `<span class="mark ${veg ? "veg" : "non"}" role="img" aria-label="${veg ? "Vegetarian" : "Non-vegetarian"}"></span>`);
  // once the order system is on, the dashboard's price is the real one
  const priceNow = (it) => { const p = window.SEREN_SHOP && window.SEREN_SHOP.prices[it.id || it.oid]; return p ? p.price / 100 : it.price; };
  const row = (it) => `<li class="w${it.when.rank}"><img class="td-pic" src="img/t-${esc(it.pic)}.webp" alt="" width="84" height="84" loading="lazy">
    <span class="td-n">${mark(it.veg)}<span><b>${esc(it.name)}</b>${it.desc ? `<small class="mp-d">${esc(it.desc)}</small>` : ""}<em class="mp-w">${esc(it.when.label)}</em></span></span>
    <span class="td-p">₹${priceNow(it).toLocaleString("en-IN")}${it.when.rank === 0 && window.SEREN_ORDER ? window.SEREN_ORDER.slot(it.id || it.oid) : ""}</span></li>`;

  function showEverything() {
    const day = D.dayIndex();
    const only = $("#onlyToday").checked;
    const sections = SECTIONS
      .map(([title, items]) => [title, items.map((it) => ({ ...it, when: whenOn(it, day) })).filter((it) => !only || it.when.rank === 0).sort((a, b) => a.when.rank - b.when.rank)])
      .filter(([, items]) => items.length);
    $("#chips").innerHTML = sections.map(([title]) => `<a href="#${slug(title)}">${esc(title)}</a>`).join("");
    $("#allList").innerHTML = sections.map(([title, items]) => `<div class="td-g" id="${slug(title)}"><h3>${esc(title)}</h3><ul>${items.map(row).join("")}</ul></div>`).join("");
    watchSections();
  }

  /* the chip of the section being read is highlighted and kept in view */
  let sectionsSeen;
  function watchSections() {
    if (sectionsSeen) sectionsSeen.disconnect();
    sectionsSeen = new IntersectionObserver((entries) => {
      const e = entries.find((x) => x.isIntersecting);
      if (!e) return;
      document.querySelectorAll("#chips a").forEach((a) => {
        const on = a.hash === `#${e.target.id}`;
        a.classList.toggle("on", on);
        if (on) $("#chips").scrollTo({ left: a.offsetLeft - 60, behavior: reduce ? "auto" : "smooth" });
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    document.querySelectorAll("#allList .td-g").forEach((g) => sectionsSeen.observe(g));
  }

  /* ---------- today's pick, with its picture ---------- */
  function showPick() {
    const name = $("#todayPick").dataset.pick;
    const it = D.items.find((x) => x.name === name);
    const pic = $("#pickPic");
    const src = it && `img/t-${pictureOf(it)}.webp`;
    if (!src || pic.getAttribute("src") === src) return;
    pic.src = src;
    if (!reduce && pic.animate) pic.animate([{ transform: "translateY(-30px) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 700, easing: "cubic-bezier(.3,1.5,.5,1)" });
  }

  /* ---------- tabs ---------- */
  function show(view) {
    document.querySelectorAll(".mp-view").forEach((v) => { v.hidden = v.id !== view; });
    document.querySelectorAll(".mp-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === view)));
  }
  $(".mp-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-view]");
    if (b) { show(b.dataset.view); window.scrollTo(0, 0); }
  });
  $("#chips").addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault(); // the Back button should leave the menu, not walk through the sections
    document.getElementById(a.hash.slice(1)).scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  });
  $("#onlyToday").addEventListener("change", showEverything);
  document.addEventListener("seren:today", () => { showPick(); showEverything(); });
  showPick();
  showEverything();
  if (location.hash === "#all") show("everything");
})();
