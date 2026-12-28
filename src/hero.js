/* The desserts on the opening screen: a few from today's menu, one at a time on the café table.
   Works without the animation library (then they simply swap). */
(function () {
  "use strict";
  const D = window.SEREN_DAILY;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const img = (name) => `img/${name}.webp`;
  const PICTURES = window.SEREN_PICTURES || {};
  function load(im, name) { // the small copy where that is sharp enough
    const [w, , small] = PICTURES[name] || [];
    im.decoding = "async";
    if (small) { im.sizes = "(max-width:860px) 180px, 280px"; im.srcset = `img/s-${name}.webp ${small}w, ${img(name)} ${w}w`; }
    im.src = img(name);
    return im;
  }
  const CAT = new Map(window.SEREN_CATALOG.map((c) => [c.id, c]));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = $("#hero"), dish = $("#hDish"), now = $("#hNow"), pick = $("#hPick"), stage = $(".h-stage");
  // which kinds to show, in this order: [start of the product id, a line about it]
  const KINDS = [
    ["fruit", "It looks like fruit. It isn't."], ["gelato", "Churned this morning"], ["bomb", "Filled the moment you order"],
    ["choux", "A crisp shell, piped full"], ["ent", "Layered by hand"], ["cookie", "Gooey in the middle"], ["croissant", "Baked this morning"],
  ];
  const PALE = /fior|coconut|vanilla/; // white on a cream wall: only when nothing else is on
  const OWN_SHADOW = /^(choux|ent|croissant|gelato)/; // their picture already stands on a shadow (tools/pictures.py)
  const EVERY = 5000;
  let list = [], at = 0, timer = 0, paused = reduce, held = false;

  function choose() {
    const items = D.menuFor(D.dayIndex()).flatMap((g) => g.items).map((it) => ({ ...it, img: (CAT.get(it.id) || {}).img })).filter((it) => it.img);
    const seen = new Set();
    list = KINDS.map(([kind, line]) => {
      const some = items.filter((x) => x.id.startsWith(kind));
      const it = some.find((x) => !PALE.test(x.id)) || some[0];
      return it && { ...it, line };
    }).filter((it) => it && !seen.has(it.img) && seen.add(it.img)).slice(0, 6);
  }

  // The wall takes a hint of the dessert's own colour.
  function tint(im) {
    try {
      const c = document.createElement("canvas"); c.width = c.height = 12; // from the thumbnail: reading the big picture back would hold up the page
      const x = c.getContext("2d"); x.drawImage(im, 0, 0, 12, 12);
      const d = x.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; r += d[i] * a; g += d[i + 1] * a; b += d[i + 2] * a; n += a; }
      if (!n) return;
      const [was, next] = [stage.querySelector(".h-wall.on"), stage.querySelector(".h-wall:not(.on)")];
      next.style.setProperty("--wall", `color-mix(in srgb, rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)}) 24%, #EFEDE7)`);
      next.classList.add("on"); was.classList.remove("on");
    } catch (e) { /* the wall stays cream */ }
  }

  function show(i, dir = 1) {
    if (!list.length) return;
    at = (i + list.length) % list.length;
    const it = list[at], old = dish.querySelectorAll("img"), im = new Image();
    im.alt = ""; load(im, it.img);
    dish.classList.toggle("own", OWN_SHADOW.test(it.id));
    const g = !reduce && window.gsap;
    dish.insertBefore(im, dish.querySelector(".shade").nextSibling);
    const hint = new Image(); hint.onload = () => { if (list[at] === it) tint(hint); }; hint.src = (PICTURES[it.img] || [])[3] ? img(`t-${it.img}`) : img(it.img);
    if (g) {
      old.forEach((o) => g.to(o, { x: -dir * window.innerWidth * 0.32, rotate: -dir * 16, scale: 0.7, opacity: 0, duration: 0.55, ease: "power2.in", overwrite: true, onComplete: () => o.remove() }));
      g.fromTo(im, { y: -window.innerHeight * 0.4, rotate: dir * 8, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 0.6, ease: "power2.in", delay: old.length ? 0.25 : 0 });
      g.fromTo(im, { scaleY: 1, scaleX: 1 }, { keyframes: { scaleY: [1, 0.88, 1.05, 1], scaleX: [1, 1.07, 0.98, 1] }, transformOrigin: "50% 100%", duration: 0.5, ease: "sine.out", delay: old.length ? 0.85 : 0.6 });
    } else old.forEach((o) => o.remove());
    now.innerHTML = `<small>On today's menu</small><b>${esc(it.name)}</b><span><strong>${D.sizeGroup(it.id) ? "from " : ""}₹${it.price.toLocaleString("en-IN")}</strong> · <i>${esc(it.line)}</i></span>`;
    if (g) g.from(now.children, { y: 14, opacity: 0, duration: 0.6, stagger: 0.06, ease: "expo.out", delay: 0.25 });
    pick.querySelectorAll("[data-i]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.i) === at)));
    load(new Image(), list[(at + 1) % list.length].img); // ready for the next change
    again();
  }
  function again() {
    clearTimeout(timer);
    if (!paused) timer = setTimeout(() => { if (held || document.hidden || Number(hero.dataset.p || 0) > 0.02) again(); else show(at + 1); }, EVERY);
  }

  function build() {
    choose();
    pick.innerHTML = list.map((it, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(it.name)}</button>`).join("") +
      (reduce ? "" : `<button type="button" class="h-pause${paused ? " off" : ""}">${paused ? "Play" : "Pause"}</button>`);
    show(0);
  }
  pick.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.i) { const i = Number(b.dataset.i); if (i !== at) show(i, i > at ? 1 : -1); return; }
    paused = !paused; b.textContent = paused ? "Play" : "Pause"; b.classList.toggle("off", paused); again();
  });
  dish.addEventListener("click", () => show(at + 1));
  hero.addEventListener("focusin", (e) => { held = e.target.matches(":focus-visible"); });
  hero.addEventListener("focusout", () => { held = false; });
  let day = D.dayIndex();
  document.addEventListener("seren:today", () => { if (D.dayIndex() !== day) { day = D.dayIndex(); build(); } });
  build();
})();
