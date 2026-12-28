/* Ordering today's items, on the phone menu (menu.html) and from the website's box (index.html): tap Add, then short steps —
   your order → dine in or takeaway → your details → pay online or at the counter. The order page (order.html) takes the payment.
   Shows nothing at all until the order system is switched on (SEREN_CONFIG.api), so the menu works without it. */
(function () {
  "use strict";
  const P = window.SerenPay;
  if (!P || !P.enabled) return;
  if (document.body.className.includes("order-page")) return;
  const { esc, money } = P;
  const BOX = window.SEREN_BOX; // only the website has it: there the box is the order list, and these steps start after it
  const D = window.SEREN_DAILY;
  const T = (s) => (window.serenT ? window.serenT(s) : s);
  const $ = (s, r = document) => r.querySelector(s);
  const BOX_KEY = "seren-box-v1"; // the same box on the menu and on the website: what is added on one is there on the other
  const MAX = 20;
  const NAMES = new Map([...window.SEREN_CATALOG, ...D.orderData().items].map((c) => [c.id, c]));
  D.items.forEach((it) => NAMES.set(it.oid, { ...(NAMES.get(it.oid) || {}), id: it.oid, name: it.name })); // the menu's own wording
  const picture = (id) => { const it = D.items.find((x) => x.oid === id); const c = NAMES.get(id); return (it && it.pic) || (c && c.img); };
  let shop = null;               // { settings, prices, options }
  let tray = readTray();         // [{ id, opts: [], qty }]
  let step = "order";            // order | where | details | pay
  const GUEST = { name: 60, phone: 14, email: 120, birthday: 5 }; // the longest each detail can be
  const form = { mode: "", table: tableFromLink(), collect: "", notes: "", ...readGuest() };
  let times = [];                // when a takeaway from the website can be collected today
  let sending = false;

  // A table's QR code opens the menu as ...?table=5
  function tableFromLink() {
    const t = new URLSearchParams(location.search).get("table") || "";
    return /^[A-Za-z0-9][A-Za-z0-9 -]{0,9}$/.test(t) ? t : "";
  }
  if (form.table) form.mode = "dinein";
  // Regulars don't type everything again: kept on their own phone only.
  function readGuest() {
    let v = {};
    try { v = JSON.parse(localStorage.getItem("seren-guest-v1") || "{}") || {}; } catch (e) { /* nothing kept */ }
    return { ...Object.fromEntries(Object.entries(GUEST).map(([k, max]) => [k, typeof v[k] === "string" ? v[k].slice(0, max) : ""])), optIn: v.optIn === true };
  }
  function saveGuest() { try { localStorage.setItem("seren-guest-v1", JSON.stringify({ ...Object.fromEntries(Object.keys(GUEST).map((k) => [k, form[k]])), optIn: form.optIn })); } catch (e) { /* typed again next time */ } }
  function readTray() {
    let list = [];
    if (BOX) list = BOX.items();
    else try { list = Object.values(JSON.parse(localStorage.getItem(BOX_KEY) || "{}") || {}); } catch (e) { /* storage blocked: an empty order */ }
    return list.filter((l) => l && NAMES.has(l.id) && Number.isInteger(l.qty) && l.qty > 0 && (l.opts === undefined || (Array.isArray(l.opts) && l.opts.every((o) => typeof o === "string"))))
      .map((l) => ({ id: l.id, opts: l.opts || [], qty: Math.min(MAX, l.qty) }));
  }
  function saveTray() {
    if (BOX) { BOX.putLines(tray); return; }
    const lines = tray.map((l) => { const key = l.opts.length ? `${l.id}|${l.opts.join(",")}` : l.id; return [key, { ...l, key, labels: chosen(l).map((c) => c.name) }]; });
    try { localStorage.setItem(BOX_KEY, JSON.stringify(Object.fromEntries(lines))); } catch (e) { /* private mode: the order stays until the page closes */ }
  }

  /* ---------- what can be ordered now ---------- */
  const onToday = (id) => { const it = D.items.find((x) => x.oid === id); return Boolean(it && it.on[D.dayIndex()]); };
  const priceNow = (id) => { const p = shop && shop.prices[id]; return p && p.available && p.left !== 0 ? p : null; };
  const groupsOf = (id) => (shop && shop.options.get(id)) || [];
  const chosen = (l) => groupsOf(l.id).flatMap((g) => g.choices.filter((c) => l.opts.includes(`${g.id}-${c.id}`)));
  const canOrder = (id) => Boolean(shop && onToday(id) && priceNow(id));
  const unit = (l) => priceNow(l.id).price + chosen(l).reduce((n, c) => n + c.price, 0);
  const label = (l) => { const c = chosen(l); return NAMES.get(l.id).name + (c.length ? ` (${c.map((x) => x.name).join(", ")})` : ""); };
  const countOf = (id) => tray.filter((l) => l.id === id).reduce((n, l) => n + l.qty, 0);
  const count = () => tray.reduce((n, l) => n + l.qty, 0);
  const total = () => tray.reduce((n, l) => n + unit(l) * l.qty, 0);
  const packing = () => (form.mode === "pickup" ? Number(shop.settings.charges.packing) || 0 : 0);
  function due() { // what the server will charge: items, packing for takeaway, the service charge if the shop has one, whole rupees
    const service = form.mode === "dinein" ? Math.round((total() * (Number(shop.settings.charges.servicePercent) || 0)) / 100) : 0;
    const exact = total() + packing() + service;
    return { service, total: shop.settings.charges.roundOff ? Math.round(exact / 100) * 100 : exact };
  }

  function change(id, opts, by) {
    const key = opts.join();
    const line = tray.find((l) => l.id === id && l.opts.join() === key);
    const room = Math.min(MAX, priceNow(id) && priceNow(id).left !== undefined ? priceNow(id).left : MAX) - countOf(id);
    if (by > 0 && room < by) { say(priceNow(id) && priceNow(id).left !== undefined ? "That's all we have left today" : "For larger orders, please ask us at the counter"); return; }
    if (line) line.qty += by; else if (by > 0) tray.push({ id, opts, qty: by });
    tray = tray.filter((l) => l.qty > 0);
    saveTray();
    refresh();
  }

  /* ---------- the Add button on each row ---------- */
  function slotInner(id) {
    const n = countOf(id);
    const name = NAMES.get(id).name;
    if (!n) return `<button type="button" class="mo-add" data-add="${esc(id)}" aria-label="${esc(`${T("Add")} ${T(name)}`)}">Add</button>`;
    return `<span class="mo-step"><button type="button" data-less="${esc(id)}" aria-label="One less">−</button><b aria-live="polite">${n}</b><button type="button" data-add="${esc(id)}" aria-label="One more">+</button></span>`;
  }
  window.SEREN_ORDER = {
    onToday: (id) => onToday(id) || /^x-/.test(id), // products the owner added in the dashboard aren't in the weekly plan
    setShop, open: () => { tray = readTray(); if (tray.length) { step = STEPS[0]; draw(); if (!sheet.open) sheet.showModal(); askTimes(); } },
    slot: (id) => (id && canOrder(id) ? `<span class="mo-slot" data-slot="${esc(id)}">${slotInner(id)}</span>` : ""),
  };

  const bar = document.createElement("div");
  bar.className = "mo-bar"; bar.hidden = true;
  bar.innerHTML = `<button type="button" class="mo-go"><span class="mo-n"></span><span>View order</span><b class="mo-t"></b></button>`;
  const sheet = document.createElement("dialog");
  sheet.className = "mo-sheet"; sheet.setAttribute("aria-labelledby", "moTitle"); sheet.setAttribute("data-lenis-prevent", "");
  const note = document.createElement("p");
  note.className = "mo-toast"; note.setAttribute("role", "status");
  document.body.append(sheet, note);
  if (!BOX) document.body.append(bar); // the website has its own bar for the box

  let noteTimer;
  function say(text) {
    (sheet.open ? sheet : document.body).append(note);
    note.textContent = text; note.classList.add("on");
    clearTimeout(noteTimer); noteTimer = setTimeout(() => note.classList.remove("on"), 2600);
  }

  function drawSlots() {
    document.querySelectorAll("[data-slot]").forEach((el) => {
      const html = slotInner(el.dataset.slot);
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
    });
  }
  function refresh() {
    const gone = shop ? tray.filter((l) => !canOrder(l.id) || groupsOf(l.id).some((g) => g.required && !chosen(l).some((c) => g.choices.includes(c)))) : [];
    if (gone.length && BOX) { if (sheet.open && step !== "choose") sheet.close(); drawSlots(); return; } // the box itself says what to take out
    if (gone.length) { tray = tray.filter((l) => !gone.includes(l)); saveTray(); say(`${T(NAMES.get(gone[0].id).name)}: ${T("no longer available today")}`); }
    drawSlots();
    const n = shop ? count() : 0;
    bar.hidden = !n;
    document.body.classList.toggle("has-order", !BOX && n > 0);
    if (n) { $(".mo-n", bar).textContent = n; $(".mo-t", bar).textContent = money(total()); }
    if (sheet.open) { if (n) draw(); else sheet.close(); }
  }

  /* ---------- choices (which soft drink, a size, add-ons) ---------- */
  function askChoices(id) {
    const groups = groupsOf(id);
    const isSize = (g) => g.id === "size" && g.required; // sizes show their full price, and the first one is ticked
    step = "choose";
    sheet.innerHTML = `<form class="mo-in" novalidate>${head(NAMES.get(id).name)}${window.serenContains(id) ? `<small class="has">${esc(window.serenContains(id))}</small>` : ""}
      ${groups.map((g) => `<fieldset class="mo-opts"><legend>${esc(g.name)}</legend>${g.choices.map((c, n) => `<label><input type="${g.pick === "many" ? "checkbox" : "radio"}" name="${esc(g.id)}" value="${esc(`${g.id}-${c.id}`)}" ${isSize(g) && !n ? "checked" : ""}><span>${esc(c.name)}</span>${isSize(g) ? `<b>${esc(money(priceNow(id).price + c.price))}</b>` : c.price ? `<b>+${esc(money(c.price))}</b>` : ""}</label>`).join("")}${isSize(g) && D.sizeGroup(id) ? `<p class="os-note">${esc(D.LARGE_NOTE)} Tell us at the counter.</p>` : ""}</fieldset>`).join("")}
      <p class="mo-err" role="alert"></p><button type="submit" class="mo-main">Add to order</button></form>`;
    if (!sheet.open) sheet.showModal();
    $("form", sheet).addEventListener("submit", (e) => {
      e.preventDefault();
      const picked = [...sheet.querySelectorAll("input:checked")].map((i) => i.value);
      const missing = groups.find((g) => g.required && !g.choices.some((c) => picked.includes(`${g.id}-${c.id}`)));
      if (missing) { $(".mo-err", sheet).textContent = "Please choose one"; return; }
      sheet.close();
      change(id, picked.sort(), 1);
    });
  }

  function add(id) { if (groupsOf(id).length) askChoices(id); else change(id, [], 1); }
  // less from the menu row: the line added last goes first
  function less(id) { const l = tray.filter((x) => x.id === id).pop(); if (l) change(id, l.opts, -1); }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-slot] :is([data-add],[data-less])");
    if (!b || !shop) return;
    if (b.dataset.add) add(b.dataset.add); else less(b.dataset.less);
  });

  /* ---------- the steps ---------- */
  const STEPS = BOX ? ["where", "details", "pay"] : ["order", "where", "details", "pay"];
  const TITLES = { order: "Your order", where: "Dine in or takeaway?", details: "Your details", pay: "How would you like to pay?" };
  const head = (title, back) => `<header class="mo-head">${back ? `<button type="button" class="mo-x" data-back aria-label="Back">←</button>` : ""}<h2 id="moTitle">${esc(title)}</h2><button type="button" class="mo-x" data-close aria-label="Close">×</button></header>`;
  const dots = () => `<ol class="mo-dots" aria-hidden="true">${STEPS.map((s) => `<li class="${STEPS.indexOf(s) <= STEPS.indexOf(step) ? "on" : ""}"></li>`).join("")}</ol>`;
  const ICON = {
    dinein: `<svg viewBox="0 0 64 48" aria-hidden="true"><circle cx="32" cy="24" r="15"/><circle cx="32" cy="24" r="9"/><path d="M8 6v12a3 3 0 0 0 6 0V6M11 6v36M54 42V6c-5 3-6 9-6 16h6"/></svg>`,
    pickup: `<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M16 15h32l3 29H13zM24 20v-7a8 8 0 0 1 16 0v7"/><path d="M22 32c5-5 15-5 20 0"/></svg>`,
    online: `<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="20" y="3" width="24" height="42" rx="4"/><path d="M28 39h8M27 21l4 4 7-8"/></svg>`,
    counter: `<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8 28h48v16H8zM14 28v-6h22v6M42 28V12h12v16M45 17h6"/></svg>`,
  };
  const card = (name, value, title, text, on) => `<button type="button" class="mo-card ${on ? "on" : ""}" data-pick="${name}" data-value="${value}" aria-pressed="${Boolean(on)}">${ICON[value]}<b>${esc(title)}</b><small>${esc(text)}</small></button>`;

  const noteField = () => `<label class="mo-note"><span>Anything we should know? <i>(optional)</i></span><input name="notes" autocomplete="off" maxlength="200" placeholder="Allergies, less sugar…" value="${esc(form.notes)}"></label>`;
  async function askTimes() {
    if (!BOX || !shop.settings.pickup) return;
    try { const [day] = (await P.api("/api/slots?notice=0")).days; times = day && day.date === dayKey() ? day.times : []; } catch (e) { times = []; }
    if (sheet.open && step === "where") { readForm(); draw(); }
  }
  const dayKey = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // today's date in India

  function draw() {
    if (step === "choose") return;
    const s = shop.settings;
    let body = "";
    if (step === "order") {
      body = `<ul class="mo-lines">${tray.map((l, i) => `<li><img src="img/t-${esc(picture(l.id))}.webp" alt="" width="56" height="56"><span><b>${esc(label(l))}</b><small>${esc(money(unit(l) * l.qty))}</small></span>
          <span class="mo-step"><button type="button" data-line="${i}" data-by="-1" aria-label="One less">−</button><b>${l.qty}</b><button type="button" data-line="${i}" data-by="1" aria-label="One more">+</button></span></li>`).join("")}</ul>
        ${noteField()}
        <button type="button" class="mo-link" data-close>Add something more</button>
        <p class="mo-total"><span>Total</span><b>${esc(money(total()))}</b></p>
        <button type="button" class="mo-main" data-next="where">Continue</button>`;
    } else if (step === "where") {
      body = `<div class="mo-cards">${s.dineIn ? card("mode", "dinein", "Dine in", "We bring it to you", form.mode === "dinein") : ""}${s.pickup ? card("mode", "pickup", "Takeaway", "Packed for you to take", form.mode === "pickup") : ""}</div>
        ${form.mode === "dinein" ? `<form class="mo-form" novalidate>
          <label><span>Table number <i>(leave empty if you aren't seated yet)</i></span><input name="table" autocomplete="off" maxlength="10" value="${esc(form.table)}"></label>
          <p class="mo-err" role="alert"></p><button type="submit" class="mo-main">Continue</button></form>` : ""}
        ${form.mode === "pickup" && BOX ? `<form class="mo-form" novalidate>
          <label><span>When will you collect it?</span><select name="collect"><option value="">As soon as it's ready</option>${times.map((t) => `<option value="${esc(t)}" ${t === form.collect ? "selected" : ""}>${esc(window.serenTimeLabel ? window.serenTimeLabel(t) : t)}</option>`).join("")}</select></label>
          <p class="mo-err" role="alert"></p><button type="submit" class="mo-main">Continue</button></form>` : ""}`;
    } else if (step === "details") {
      body = `<form class="mo-form" novalidate>
          <label><span>Your name</span><input name="name" autocomplete="name" maxlength="60" value="${esc(form.name)}"></label>
          <label><span>Mobile number</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="14" placeholder="10-digit mobile" value="${esc(form.phone)}"></label>
          <label><span>Email <i>(optional)</i></span><input name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" maxlength="120" placeholder="name@gmail.com" value="${esc(form.email)}"></label>
          <label><span>Birthday <i>(optional, day and month)</i></span><input name="birthday" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="DD/MM" value="${esc(form.birthday)}"></label>
          ${BOX ? noteField() : ""}
          <label class="mo-tick"><input type="checkbox" name="optIn" ${form.optIn ? "checked" : ""}><span>Send me SEREN's offers and birthday wishes on WhatsApp</span></label>
          <p class="mo-err" role="alert"></p><button type="submit" class="mo-main">Continue to payment</button>
          <p class="mo-small">Used for your order and your bill. We never sell or share it.</p></form>`;
    } else {
      const d = due();
      body = `<ul class="mo-sum"><li><span>${esc(count() === 1 ? "1 item" : `${count()} items`)}</span><b>${esc(money(total()))}</b></li>
          ${packing() ? `<li><span>Packing</span><b>${esc(money(packing()))}</b></li>` : ""}${d.service ? `<li><span>Service charge ${esc(s.charges.servicePercent)}% (optional — ask staff to remove)</span><b>${esc(money(d.service))}</b></li>` : ""}</ul>
        <p class="mo-total"><span>${form.mode === "dinein" ? "Dine in" : "Takeaway"}</span><b>${esc(money(d.total))}</b></p>
        <div class="mo-cards">${s.payOnline ? card("pay", "online", "Pay online", s.payOnline === "gateway" ? "UPI, card or netbanking" : "Any UPI app") : ""}${card("pay", "counter", "Pay at the counter", "Cash, UPI or card")}</div>
        <p class="mo-err" role="alert"></p><p class="mo-small">We start making your order as soon as it is paid.</p>`;
    }
    const keep = document.activeElement && sheet.contains(document.activeElement) ? document.activeElement.dataset : null;
    sheet.innerHTML = `<div class="mo-in">${head(TITLES[step], step !== STEPS[0])}${dots()}${body}</div>`;
    const again = keep && keep.line !== undefined && sheet.querySelector(`[data-line="${keep.line}"][data-by="${keep.by}"]`);
    if (again) again.focus();
  }
  function go(next) { step = next; draw(); $(".mo-in", sheet).scrollTop = 0; $("h2", sheet).tabIndex = -1; $("h2", sheet).focus({ preventScroll: true }); }

  function readForm() {
    sheet.querySelectorAll("input[name],select[name]").forEach((i) => { if (i.name in form) form[i.name] = i.type === "checkbox" ? i.checked : i.value.trim(); });
  }
  const mobile = () => form.phone.replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
  function birthday() { // "4/3" or "04/03" -> "03-04"; null when it isn't a day of the year
    if (!form.birthday) return "";
    const m = form.birthday.match(/^(\d{1,2})[/. -](\d{1,2})$/) || form.birthday.match(/^(\d{2})(\d{2})$/);
    const last = m && [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m[2] - 1];
    return last && Number(m[1]) >= 1 && Number(m[1]) <= last ? `${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
  }
  function formProblem() {
    if (step === "where") return form.table && !/^[A-Za-z0-9][A-Za-z0-9 -]{0,9}$/.test(form.table) ? ["table", "Please check the table number"] : null;
    if (form.name.length < 2) return ["name", "Please tell us your name"];
    if (!/^[6-9]\d{9}$/.test(mobile())) return ["phone", "Please enter a 10-digit mobile number"];
    if (form.email && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(form.email)) return ["email", "Please check the email address"];
    if (birthday() === null) return ["birthday", "Please check the birthday (day and month)"];
    return null;
  }

  bar.addEventListener("click", () => { step = "order"; draw(); sheet.showModal(); loadShop(); });
  sheet.addEventListener("submit", (e) => {
    if (!e.target.classList.contains("mo-form")) return;
    e.preventDefault(); readForm();
    const bad = formProblem();
    if (bad) { $(".mo-err", sheet).textContent = bad[1]; e.target.elements.namedItem(bad[0]).focus(); return; }
    if (step === "details") saveGuest();
    go(STEPS[STEPS.indexOf(step) + 1]);
  });
  sheet.addEventListener("input", () => { const er = $(".mo-err", sheet); if (er) er.textContent = ""; });
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet && !sending) { readForm(); sheet.close(); return; } // tapped beside the sheet
    const b = e.target.closest("button");
    if (!b || sending) return;
    const d = b.dataset;
    if (d.close !== undefined) { readForm(); sheet.close(); }
    else if (d.back !== undefined) { readForm(); go(STEPS[STEPS.indexOf(step) - 1]); }
    else if (d.next) { readForm(); go(d.next); }
    else if (d.line !== undefined) { const l = tray[Number(d.line)]; readForm(); if (l) change(l.id, l.opts, Number(d.by)); }
    else if (d.pick === "mode") { form.mode = d.value; if (d.value === "pickup" && !BOX) go("details"); else { draw(); $("input[name=table],select", sheet).focus({ preventScroll: true }); } }
    else if (d.pick === "pay") place(d.value, b);
  });
  sheet.addEventListener("cancel", (e) => { if (sending) e.preventDefault(); });

  async function place(payAt, button) {
    const err = $(".mo-err", sheet);
    sending = true; err.textContent = "";
    sheet.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    button.classList.add("busy");
    try {
      const res = await P.api("/api/orders", { method: "POST", body: { shop: true, payAt, mode: form.mode, name: form.name, table: form.mode === "dinein" ? form.table : "", phone: form.phone, email: form.email, birthday: birthday() || "", optIn: form.optIn, notes: form.notes, collect: BOX && form.mode === "pickup" ? form.collect : "",
        items: tray.map((l) => ({ id: l.id, qty: l.qty, ...(l.opts.length ? { opts: l.opts } : {}) })) } });
      P.rememberOrder(res.code, res.token);
      tray = []; saveTray();
      try { if (BOX) sessionStorage.setItem("seren-from", "site"); else sessionStorage.removeItem("seren-from"); } catch (e) { /* the order page then leads back to the menu */ }
      location.href = P.orderUrl(res.code, res.token, payAt === "online");
    } catch (ex) {
      sending = false;
      sheet.querySelectorAll("button").forEach((b) => { b.disabled = false; });
      button.classList.remove("busy");
      err.textContent = ex.message;
      if (ex.status === 409) { if (BOX) document.dispatchEvent(new Event("visibilitychange")); else loadShop(); } // something sold out: fresh prices, and the order list drops it
    }
  }
  // back from the order page with the phone's Back button: start clean
  window.addEventListener("pageshow", (e) => { if (e.persisted) { sending = false; if (sheet.open) sheet.close(); if (BOX) BOX.reload(); else { tray = readTray(); loadShop(); lastOrder(); } } });

  /* ---------- the order placed last, one tap away ---------- */
  const mine = document.createElement("a");
  mine.className = "mo-mine"; mine.hidden = true;
  if (!BOX) $(".mp-tabs").after(mine);
  function lastOrder() {
    const o = P.savedOrders()[0];
    mine.hidden = !o || Date.now() - o.at > 4 * 3600000;
    if (!mine.hidden) { mine.href = P.orderUrl(o.code, o.token); mine.textContent = "See your order and its status"; }
  }

  function setShop(data) {
    shop = data ? { settings: data.settings, prices: data.prices, options: new Map((data.products || []).filter((p) => (p.options || []).length && !p.hidden).map((p) => [p.id, p.options])) } : null;
    if (data) (data.products || []).filter((p) => p.custom && !p.hidden).forEach((p) => NAMES.set(p.id, { id: p.id, name: p.name }));
    if (BOX) refresh();
  }
  let last = "";
  async function loadShop() {
    try {
      const data = await P.api("/api/menu");
      const open = Boolean(data.settings.phoneOrders && (data.settings.dineIn || data.settings.pickup));
      setShop(open ? data : null);
      window.SEREN_SHOP = { prices: data.prices, products: data.products };
      const now = JSON.stringify([open, data.prices, data.products]);
      if (now !== last) { last = now; document.dispatchEvent(new CustomEvent("seren:shop")); } // the lists redraw with live prices and Add buttons
      refresh();
    } catch (e) { if (!shop) refresh(); /* the menu itself still works */ }
  }
  document.addEventListener("seren:today", () => refresh());
  if (BOX) { document.addEventListener("seren:box", () => { tray = readTray(); refresh(); }); return; } // checkout.js asks the shop for the website
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loadShop(); });
  setInterval(() => { if (!document.hidden) loadShop(); }, 60000);
  lastOrder();
  loadShop();
})();
