/* The order page: status timeline, UPI payment if still unpaid, invoice once paid. Link: order.html#CODE.TOKEN */
(function () {
  "use strict";
  const P = window.SerenPay;
  const { esc, money } = P;
  const card = document.getElementById("orderCard");
  const STEPS = [
    ["awaiting_payment", "Order placed"],
    ["payment_submitted", "Payment sent"],
    ["paid", "Payment confirmed"],
    ["preparing", "Being made"],
    ["ready", "Ready"],
    ["completed", "Done"],
  ];
  // ordered on the phone menu inside the shop: fewer steps, and the number we call out
  const SHOP_STEPS = [["awaiting_payment", "Ordered"], ["paid", "Paid"], ["preparing", "Being made"], ["ready", "Ready"]];
  let timer;
  let lastStatus = "";
  let busy = false; // the payment window is open: don't redraw underneath it

  function parseHash() {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch (e) { return null; } // a broken link counts as no order
    const m = hash.match(/^(SRN-[A-Z0-9]{6})\.([A-Za-z0-9_-]{32})$/);
    return m ? { code: m[1], token: m[2] } : null;
  }

  const when = (iso) => new Date(iso).toLocaleString(locale(), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const locale = () => (window.serenLocale ? window.serenLocale() : "en-IN");
  const timeLabel = (hhmm) => (window.serenTimeLabel ? window.serenTimeLabel(hhmm) : hhmm);
  const dayLabel = (ymd) => new Date(`${ymd}T00:00:00`).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });

  function stepIndex(status) {
    if (status === "out_for_delivery") return 4;
    if (status === "on_tab") return 2;
    return STEPS.findIndex(([s]) => s === status);
  }

  // "Need help?" line: the shop's phone and WhatsApp numbers are only used if they are plain digits
  function help(contact, code) {
    const c = contact || {};
    const phone = /^\+?\d{5,15}$/.test(String(c.phone ?? "")) ? String(c.phone) : "";
    const wa = /^\d{5,15}$/.test(String(c.whatsapp ?? "")) ? String(c.whatsapp) : "";
    if (!phone && !wa) return "";
    const call = phone ? `Call <a href="tel:${phone}">${esc(phone)}</a>` : "";
    const chat = wa ? `${phone ? " or " : ""}<a href="https://wa.me/${encodeURIComponent(wa)}?text=${encodeURIComponent(`Hi SEREN, about order ${code}`)}" target="_blank" rel="noopener">WhatsApp us</a>` : "";
    return `<p class="op-msg">Need help? ${call}
        ${chat}</p>`;
  }

  // Google review links must be https; anything else is dropped
  function safeHttps(url) {
    try { const u = new URL(String(url)); return u.protocol === "https:" ? u.href : ""; } catch (e) { return ""; }
  }

  function renderShop(data, ref) {
    const o = data.order;
    const dine = o.mode === "dinein";
    const unpaid = o.status === "awaiting_payment";
    const owes = !o.paid && ["on_tab", "preparing", "ready"].includes(o.status); // the counter sent it to the kitchen first
    const over = ["cancelled", "expired", "completed"].includes(o.status);
    const online = data.gateway ? "gateway" : data.pay ? "upi" : "";
    const at = o.status === "payment_submitted" ? 0 : o.status === "completed" ? 9 : SHOP_STEPS.findIndex(([s]) => s === (o.status === "on_tab" ? "paid" : o.status));
    const [title, text] = {
      awaiting_payment: o.payAt === "counter" ? ["Pay at the counter", "Show this number at the counter. We start as soon as it is paid."] : ["Almost there", "We start making your order as soon as it is paid."],
      payment_submitted: ["Checking your payment", "We have your payment reference and are checking it now."],
      paid: ["Thank you, it's paid", dine ? "Your order is with the kitchen. We'll bring it to you." : o.collect ? "We'll have it ready for the time you chose. Show this number when you come." : "Your order is with the kitchen. We'll call your number."],
      on_tab: ["Your order is in", "It's with the kitchen now."],
      preparing: ["Being made", dine ? "We'll bring it to you." : "We'll call your number when it is ready."],
      ready: ["Ready!", dine ? "It's on its way to you." : "Please collect it at the counter."],
      completed: ["Enjoy!", "Thank you for coming to SEREN."],
      cancelled: ["Order cancelled", o.creditNote ? "Your money has been refunded." : "Nothing was charged. If you did pay, please show this at the counter."],
      expired: ["This order has lapsed", "It wasn't paid in time. Please order again from the menu."],
    }[o.status] || [o.statusLabel, ""];
    card.innerHTML = `
      <div class="os-no ${o.status === "ready" ? "ready" : ""}"><span>Order number</span><b>${esc(Number(o.number) || 0)}</b>
        <em><i>${esc(dine ? "Dine in" : "Takeaway")}</i>${dine && o.table ? ` · <i>${esc(`Table ${o.table}`)}</i>` : ""}${o.collect ? ` · <i>${esc(window.serenTimeLabel ? window.serenTimeLabel(o.collect) : o.collect)}</i>` : ""}</em></div>
      <h1 class="display">${esc(title)}</h1>
      <p class="op-msg">${esc(text)}</p>
      ${over ? "" : `<ol class="steps four">${SHOP_STEPS.map(([s, l], i) => [s, s === "paid" && owes ? "In the kitchen" : l, i]).map(([, l, i]) => `<li class="${i < at ? "was" : i === at ? "now" : ""}"><i></i>${esc(l)}</li>`).join("")}</ol>`}
      ${owes ? `<p class="op-msg">Please pay at the counter before you leave.</p>` : ""}
      ${owes || (unpaid && o.payAt === "counter") ? `<p class="os-due"><span>To pay</span><b>${esc(money(o.total))}</b></p>` : ""}
      ${unpaid && o.payAt !== "counter" && online === "gateway" ? `<button type="button" class="pill fill os-pay" data-pay>${esc(`Pay ${money(o.total)}`)}</button><p class="op-msg os-how">UPI, card or netbanking</p>` : ""}
      <div class="op-pay"></div>
      <p class="err" role="alert"></p>
      ${unpaid ? `<div class="os-alt">${o.payAt === "counter" ? (online ? `<button type="button" class="pill" data-at="online">Pay online instead</button>` : "") : `<button type="button" class="pill" data-at="counter">Pay at the counter instead</button>`}</div>` : ""}
      ${!over && !unpaid ? `<a class="pill os-play" href="games.html">Play a game while you wait</a>` : ""}
      <ul class="op-lines">${o.lines.map((l) => `<li><span>${esc(`${Number(l.qty) | 0} × ${l.name}`)}</span><b>${esc(money(l.amount))}</b></li>`).join("")}
        ${(o.charges || []).map((c) => `<li><span>${esc(c.name)}</span><b>${esc(Number(c.amount) < 0 ? `−${money(-Number(c.amount))}` : money(Number(c.amount) || 0))}</b></li>`).join("")}
        <li class="tot"><span>Total</span><b>${esc(money(o.total))}</b></li></ul>
      ${data.canReview && o.status === "completed" ? reviewBlock(data) : ""}
      ${o.paid ? `<a class="pill" href="${esc(P.invoiceUrl(o.code, ref.token))}" target="_blank" rel="noopener">See your bill</a>` : ""}
      ${over ? `<a class="pill fill" href="${fromSite ? "./#today" : "menu.html"}">Back to the menu</a>` : ""}
      ${unpaid ? `<button type="button" class="linkish os-cancel">Cancel this order</button>` : ""}
      ${help(data.contact, o.code)}`;
    wireReview(ref, data);
    const err = card.querySelector(":scope > .err");
    const post = async (what, body) => {
      err.textContent = "";
      try { await P.api(`/api/orders/${encodeURIComponent(ref.code)}/${what}`, { method: "POST", body: { t: ref.token, ...body } }); await load(ref); }
      catch (ex) { err.textContent = ex.message; }
    };
    const alt = card.querySelector("[data-at]");
    if (alt) alt.addEventListener("click", async () => { alt.disabled = true; const to = alt.dataset.at; await post("pay-at", { payAt: to }); alt.disabled = false; if (to === "online") pay(); });
    const cancel = card.querySelector(".os-cancel");
    if (cancel) cancel.addEventListener("click", () => { // two taps, so a slip doesn't cancel
      if (cancel.dataset.sure) { post("cancel", {}); return; }
      cancel.dataset.sure = "1"; cancel.textContent = "Tap again to cancel the order";
      setTimeout(() => { if (cancel.isConnected) { delete cancel.dataset.sure; cancel.textContent = "Cancel this order"; } }, 4000);
    });
    const payBtn = card.querySelector("[data-pay]");
    async function pay() {
      const btn = card.querySelector("[data-pay]");
      if (!btn || busy) return;
      const out = card.querySelector(":scope > .err");
      busy = true; btn.disabled = true; out.textContent = "";
      try {
        const how = await P.gatewayPay(o, ref.token);
        busy = false;
        if (how === "paid") { await load(ref); return; }
      } catch (ex) { busy = false; out.textContent = ex.message; }
      btn.disabled = false;
      timer = setTimeout(() => load(ref), 4000); // paid in the UPI app but closed this window: the gateway tells the server
    }
    if (payBtn) payBtn.addEventListener("click", pay);
    if (unpaid && o.payAt !== "counter" && online === "upi") P.payPanel(card.querySelector(".op-pay"), { ...data.pay, code: o.code, token: ref.token, total: o.total, expiresAt: o.expiresAt }, () => load(ref));
    if (o.status === "ready" && lastStatus && lastStatus !== "ready" && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    lastStatus = o.status;
    clearTimeout(timer);
    // don't redraw while someone is typing a UPI reference
    if (!["completed", "cancelled"].includes(o.status) && !(unpaid && online === "upi" && o.payAt !== "counter")) timer = setTimeout(() => load(ref, true), unpaid || o.status === "paid" ? 8000 : 12000);
    const url = new URL(location.href);
    if (url.searchParams.has("pay")) { // came straight from "Pay online"
      url.searchParams.delete("pay");
      history.replaceState(null, "", url);
      if (payBtn) pay();
    }
  }

  // ordered from the website's box: the links on this page lead back there, not to the shop's phone menu
  let fromSite = false;
  try { fromSite = sessionStorage.getItem("seren-from") === "site"; } catch (e) { /* back to the menu then */ }

  function render(data, ref) {
    const o = data.order;
    document.body.classList.toggle("in-shop", Boolean(o.inShop));
    document.querySelectorAll(".op-top a").forEach((a) => { a.href = o.inShop && !fromSite ? "menu.html" : "./"; if (o.inShop && a.classList.contains("pill")) a.textContent = window.serenT ? window.serenT("Menu") : "Menu"; });
    if (o.inShop) { renderShop(data, ref); return; }
    const stopped = o.status === "cancelled" || o.status === "expired";
    // whatever the server added on top of the items and delivery (packing, service charge, rounding to the rupee)
    const charges = Number(o.subtotal) > 0 ? o.total - (o.subtotal - (Number(o.discount) || 0)) - (Number(o.deliveryFee) || 0) : 0;
    const at = stepIndex(o.status);
    const steps = STEPS.map(([s, label], i) => {
      const lbl = s === "ready" && o.mode === "delivery" ? (o.status === "out_for_delivery" ? "On the way" : "Ready to go")
        : s === "ready" && o.mode === "dinein" ? "Coming to you" : s === "completed" && o.mode === "dinein" ? "Served"
        : o.onTab && s === "paid" ? "In the kitchen" : o.onTab && s === "payment_submitted" ? "Pay at the end" : label;
      return `<li class="${i < at ? "was" : i === at ? "now" : ""}"><i></i>${esc(lbl)}</li>`;
    }).join("");
    card.innerHTML = `
      <p class="eyebrow">Order ${esc(o.code)}</p>
      <h1 class="display">${esc(o.statusLabel)}</h1>
      ${stopped ? `<p class="op-msg">${o.status === "expired" ? "This order wasn't paid in time. If you've already paid, enter your UPI reference below and we'll sort it out."
        : o.creditNote ? `This order was refunded (credit note ${esc(o.creditNote)}).` : "This order was cancelled. If you paid, we'll refund you. Questions? Call us."}</p>` : `<ol class="steps">${steps}</ol>`}
      ${o.onTab ? `<p class="op-msg">You're paying at the end. Tap <b>Ask for the bill</b> on the menu page when you're ready.</p>` : ""}
      <div class="op-when">${o.mode === "dinein"
        ? `<span class="hand">Dine-in</span> Table ${esc(o.table)}`
        : `<span class="hand">${o.mode === "delivery" ? "Delivery" : "Pickup"}</span> ${esc(dayLabel(o.date))} · ${esc(timeLabel(o.time))}`}</div>
      <div class="op-pay"></div>
      <ul class="op-lines">${o.lines.map((l) => `<li><span>${esc(Number(l.qty) | 0)} × ${esc(l.name)}${l.unit ? ` <small>${esc(l.unit)}</small>` : ""}</span><b>${esc(money(l.amount))}</b></li>`).join("")}
        ${o.deliveryFee ? `<li><span>Delivery</span><b>${esc(money(o.deliveryFee))}</b></li>` : ""}
        ${Array.isArray(o.charges)
          ? o.charges.map((c) => `<li><span>${esc(c.name)}</span><b>${esc(Number(c.amount) < 0 ? `−${money(-Number(c.amount))}` : money(Number(c.amount) || 0))}</b></li>`).join("")
          : charges ? `<li><span>Packing, service charge &amp; round-off</span><b>${esc(charges > 0 ? money(charges) : `−${money(-charges)}`)}</b></li>` : ""}
        ${o.discount ? `<li class="off"><span>Discount${o.coupon ? ` (${esc(o.coupon)})` : ""}</span><b>−${esc(money(o.discount))}</b></li>` : ""}
        <li class="tot"><span>Total</span><b>${esc(money(o.total))}</b></li></ul>
      ${data.canReview && o.status === "completed" ? reviewBlock(data) : ""}
      ${o.paid ? `<a class="pill fill" href="${esc(P.invoiceUrl(o.code, ref.token))}" target="_blank" rel="noopener">View &amp; print bill${o.invoiceNo ? ` · ${esc(o.invoiceNo)}` : ""}</a>` : ""}
      ${o.utr && !o.paid ? `<p class="op-msg">We have your UPI reference <b>${esc(o.utr)}</b> and we're checking it with the bank.</p>` : ""}
      ${help(data.contact, o.code)}
      <details class="op-log"><summary>Order history</summary><ul>${o.events.map((e) => `<li>${esc(when(e.at))} · ${esc(e.label)}</li>`).join("")}</ul></details>`;
    wireReview(ref, data);
    if (data.pay) P.payPanel(card.querySelector(".op-pay"), { ...data.pay, code: o.code, token: ref.token, total: o.total, expiresAt: o.status === "expired" ? null : o.expiresAt }, () => load(ref));
    // keep checking until it's finished
    clearTimeout(timer);
    if (!["completed", "cancelled"].includes(o.status) && !data.pay) timer = setTimeout(() => load(ref), 20000);
  }

  // "How was it?": stars and a comment; happy customers get the Google review link.
  function reviewBlock(data) {
    const fb = data.feedback;
    return `<form class="review" novalidate>
      <p class="hand">${fb ? "Thanks for your rating!" : "How was it?"}</p>
      <div class="stars" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${Boolean(fb && fb.stars === n)}" aria-label="${n} star${n > 1 ? "s" : ""}" data-star="${n}" class="${fb && fb.stars >= n ? "on" : ""}">★</button>`).join("")}</div>
      <textarea name="comment" rows="2" maxlength="500" placeholder="Tell us more (optional)">${esc(fb ? fb.comment : "")}</textarea>
      <button class="pill" type="submit">${fb ? "Update" : "Send"}</button>
      <p class="review-note" role="status"></p>
    </form>`;
  }

  function wireReview(ref, data) {
    const form = card.querySelector("form.review");
    if (!form) return;
    let stars = data.feedback ? data.feedback.stars : 0;
    form.querySelector(".stars").addEventListener("click", (e) => {
      const b = e.target.closest("[data-star]");
      if (!b) return;
      stars = Number(b.dataset.star);
      form.querySelectorAll("[data-star]").forEach((s) => { const n = Number(s.dataset.star); s.classList.toggle("on", n <= stars); s.setAttribute("aria-checked", String(n === stars)); });
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const out = form.querySelector(".review-note");
      if (!stars) { out.textContent = "Tap the stars first"; return; }
      try {
        const r = await P.api(`/api/orders/${encodeURIComponent(ref.code)}/feedback`, { method: "POST", body: { t: ref.token, stars, comment: form.elements.namedItem("comment").value } });
        const review = safeHttps(r.googleReviewUrl);
        out.innerHTML = review ? `Thank you! Would you share it on Google? <a href="${esc(review)}" target="_blank" rel="noopener">Write a Google review →</a>` : "Thank you! We read every message.";
      } catch (ex) { out.textContent = ex.message; }
    });
  }

  let shown = "";
  // quiet = a check in the background: a lost connection keeps what is on screen, and nothing is redrawn unless it changed
  async function load(ref, quiet) {
    clearTimeout(timer);
    if (busy) return;
    if (quiet && document.hidden) { timer = setTimeout(() => load(ref, true), 8000); return; }
    try {
      const data = await P.api(`/api/orders/${encodeURIComponent(ref.code)}?t=${encodeURIComponent(ref.token)}`);
      if (busy) return;
      const now = JSON.stringify([ref.code, data]);
      if (quiet && now === shown) { timer = setTimeout(() => load(ref, true), 8000); return; }
      shown = now;
      render(data, ref);
    } catch (e) {
      if (quiet) { timer = setTimeout(() => load(ref, true), 8000); return; }
      card.innerHTML = `<h1 class="display">Hmm.</h1><p class="op-msg">${esc(e.message)}</p><button class="pill fill" type="button">Try again</button>`;
      card.querySelector("button").addEventListener("click", () => load(ref));
    }
  }

  function mine(current) {
    const list = P.savedOrders().filter((o) => !current || o.code !== current.code);
    const box = document.getElementById("myOrders");
    box.hidden = !list.length;
    box.querySelector("ul").innerHTML = list.map((o) => `<li><a href="${esc(P.orderUrl(o.code, o.token))}">${esc(o.code)}</a> <small>${esc(new Date(o.at).toLocaleDateString("en-IN"))}</small></li>`).join("");
  }

  function listCard() {
    card.innerHTML = `<h1 class="display">Your orders</h1><p class="op-msg">${P.savedOrders().length ? "Pick an order below." : "Orders you place on this phone show up here. Open the link from your order to see it."}</p>`;
  }

  function start() {
    const ref = parseHash();
    mine(ref);
    if (ref) { load(ref); return; }
    listCard();
  }
  document.getElementById("forgetOrders").addEventListener("click", () => {
    P.forgetOrders();
    const ref = parseHash();
    mine(ref);
    if (!ref) listCard();
  });
  document.addEventListener("visibilitychange", () => { const ref = parseHash(); if (!document.hidden && ref && document.body.classList.contains("in-shop")) load(ref, true); });
  window.addEventListener("hashchange", start);
  start();
})();
