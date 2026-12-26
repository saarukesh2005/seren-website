/* Phones and tablets: starts and measures the animations of src/phone.css. The page scrolls under the finger by itself;
   nothing here ever holds it up, and nothing is hidden before its animation starts. src/motion.js calls these. */
window.SEREN_PHONE = (function () {
  "use strict";
  const $ = (s) => document.querySelector(s), all = (s, root = document) => [...root.querySelectorAll(s)];
  const NATIVE = window.CSS && CSS.supports("animation-timeline: view()") && CSS.supports("animation-range: contain 0% contain 100%");
  const links = []; // for browsers without scroll timelines: { els, name, from, to (scroll positions, measured), at }
  const link = (els, measure) => links.push({ els, measure, at: -1 });
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const topOf = (el) => el.getBoundingClientRect().top + window.scrollY;

  // The logo's three pieces and each letter get a layer of their own, so that they can move without being drawn again.
  function split(letters) {
    letters.forEach((l) => { const b = document.createElement("b"); b.append(...l.childNodes); l.append(b); });
    const svg = $("#hMark"), box = document.createElement("div");
    box.className = "h-mark"; box.id = "hMark"; box.setAttribute("aria-hidden", "true");
    [["s", "m-s"], ["arc", "m-arc"], ["dot", "m-dot"]].forEach(([name, keep]) => {
      const copy = svg.cloneNode(true); copy.removeAttribute("id"); copy.setAttribute("class", `mk-${name}`);
      all(".m-s,.m-arc,.m-dot", copy).forEach((g) => { if (!g.classList.contains(keep)) g.remove(); });
      box.append(copy);
    });
    svg.replaceWith(box);
  }

  /* ---------- the walk through the arch ---------- */
  let hero, navSolid;
  function walk(o) {
    document.documentElement.classList.add("pm");
    hero = o;
    o.letters.forEach((l, i) => l.firstChild.classList.add(i < o.left ? "l" : "r"));
    link([".h-room", ".h-neon", ".h-full", ".hero-word b", ".h-copy", ".h-pick", ".h-table", ".h-dish", ".h-mark", ".mk-arc", ".mk-dot", ".room-card", ".rc-mark"],
      () => [topOf(o.frame), topOf(o.frame) + o.frame.offsetHeight - window.innerHeight]);
  }
  function measureHero() {
    const s = hero.mark.style;
    s.setProperty("--my", `${hero.hero.clientHeight * 0.4 - hero.box().y}px`);
    s.setProperty("--lx", `${hero.landX()}px`); s.setProperty("--ly", `${hero.landY()}px`);
    s.setProperty("--ls", hero.seat.offsetHeight / hero.mark.clientHeight);
  }

  /* ---------- bomboloni: the rail rides sideways while the page goes down (only where a whole card fits the screen) ---------- */
  let ride;
  function bomboloni() {
    const pin = $("#bombPin"), rail = $("#bombRail");
    ride = document.createElement("div"); ride.className = "ride"; pin.replaceWith(ride); ride.append(pin);
    measureRide();
    link([".ride .rail", ".ride .ph img", ".ride .paper"], () => [topOf(ride), topOf(ride) + ride.offsetHeight - window.innerHeight]);
  }
  function measureRide() {
    const pin = $("#bombPin"), rail = $("#bombRail");
    ride.classList.add("ride"); ride.style.height = "";
    const need = [...pin.children].reduce((h, c) => h + c.offsetHeight, 0) + parseFloat(getComputedStyle(pin).paddingTop) + 26, far = rail.scrollWidth - document.documentElement.clientWidth;
    if (need > document.documentElement.clientHeight || far < 40) { ride.classList.remove("ride"); return; } // swiped by hand instead
    rail.style.setProperty("--far", `${far}px`);
    ride.style.height = `calc(100lvh + ${Math.round(far * 0.8)}px)`;
  }

  /* ---------- arrivals ---------- */
  const PASTRY = ["croissant", "choux", "fleurs", "madeleine", "toast"];
  const SLOW = 0.45; // a dessert that a quick swipe already carried past the middle of the screen simply stands there
  const start = new IntersectionObserver((seen) => seen.forEach((e) => {
    if (!e.isIntersecting) return;
    start.unobserve(e.target);
    const go = arrivals.get(e.target); arrivals.delete(e.target);
    if (go && e.boundingClientRect.top > window.innerHeight * SLOW) go(e.target);
  }));
  const arrivals = new Map();
  const when = (el, go) => { if (el) { arrivals.set(el, go); start.observe(el); } };
  const play = (el, how, wait = 0, vars = {}) => {
    if (wait) el.style.setProperty("--wait", `${wait}s`);
    Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
    el.dataset.in = how;
  };
  const near = new IntersectionObserver((seen) => seen.forEach((e) => { // pictures are fetched well before the finger gets there
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    (e.target.matches("img") ? [e.target] : all("img:not(.alt)", e.target)).forEach((im) => { im.loading = "eager"; });
  }), { rootMargin: "2400px 0px" });

  function cups() {
    all("#scoops .scoop").forEach((c, i) => when(c, () => {
      play(c.querySelector(".cup, .drop"), "cup", (i % 2) * 0.08, { "--tilt": i % 2 ? "9deg" : "-9deg" });
      all("h3, .addw, .cone", c).forEach((x) => play(x, "rise", 0.1));
    }));
    all('#scoops img[loading="lazy"]').forEach((im) => near.observe(im));
  }

  function begin(m) {
    bomboloni();
    all(".head h2.display").forEach((h) => { const ls = [...m.lettersOf(h)]; when(h, () => ls.forEach((l, i) => play(l, "letter", Math.min(i * 0.025, 0.5)))); });
    all(".intro .meta div").forEach((d, i) => when(d, () => { play(d, "rise", i * 0.06); all("[data-count]", d).forEach((c) => m.countUp(c)); }));
    all(".cookie").forEach((c, i) => when(c, () => {
      const right = i % 2, wait = right * 0.09;
      play(c.querySelector(".disc"), "roll", wait, { "--from": right ? "180px" : "-180px", "--turn": right ? "300deg" : "-300deg" });
      all("h3, p, .addw", c).forEach((x, n) => play(x, "rise", 0.12 + wait + n * 0.06));
    }));
    when($("#fruitView .dish"), () => m.fruitIn($('#fruitList [aria-selected="true"]').id.slice(4)));
    all("#fruitList button").forEach((b) => when(b, () => play(b, "side")));
    when($("#cake"), m.stackCake);
    all(".pcard").forEach((c) => when(c, () => {
      play(c.querySelector(".ph img:not(.alt)"), PASTRY.find((k) => c.dataset.pid.startsWith(k)) || "ent");
      all(".row, p", c).forEach((x, n) => play(x, "rise", 0.06 + n * 0.07));
    }));
    cups();
    all(".g-facts div").forEach((d, i) => when(d, () => play(d, "rise", (i % 2) * 0.1)));
    all(".bonbon").forEach((b, i) => when(b, () => play(b, "bonbon", (i % 2) * 0.1, { "--tilt": i % 2 ? "20deg" : "-20deg" })));
    all(".truffle").forEach((t) => when(t, () => play(t, "card", 0, { "--tilt": "0deg" })));
    all(".slab-card").forEach((c, i) => when(c, () => { play(c, "card", 0, { "--tilt": i % 2 ? "2deg" : "-2deg" }); play(c.querySelector(".ph img"), "spin"); }));
    all("#kmenu li").forEach((l) => when(l, () => play(l, "left")));
    const last = all("footer .big > span"); when($("footer .big"), () => last.forEach((l, i) => play(l, "bounce", i * 0.06)));
    all('img[loading="lazy"]').forEach((im) => near.observe(im));
    near.observe(ride); // the whole row at once: most of it waits beside the screen
    const bob = new IntersectionObserver((seen) => seen.forEach((e) => e.target.querySelector(".bob").classList.toggle("seen", e.isIntersecting)));
    all(".bonbon").forEach((b) => bob.observe(b));
    // after a tap on another flavour
    document.addEventListener("seren:fruit", (e) => m.fruitIn(e.detail.id));
    document.addEventListener("seren:cake", m.stackCake);
    document.addEventListener("seren:scoops", cups);

    link(["#cakeStack"], () => { const s = $("#entremets"); return [topOf(s) - window.innerHeight, topOf(s) + s.offsetHeight]; });
    link([".choc .drip svg"], () => { const s = $("#chocolates"); return [topOf(s) - window.innerHeight, topOf(s)]; });
    link([".visit-pic img"], () => { const s = $(".visit-pic"); return [topOf(s) - window.innerHeight, topOf(s) + s.offsetHeight * 0.4]; });
    link(["#progress"], () => [0, document.documentElement.scrollHeight - window.innerHeight]);
    scrolling(m);
  }

  /* ---------- the few things that follow the scroll position: positions are measured beforehand, never while scrolling ---------- */
  function scrolling(m) {
    const p = $("[data-words]"), words = m.wordsOf(p), root = document.documentElement;
    const track = $(".marquee .track"), lean = document.createElement("div"), run = track.getAnimations()[0];
    lean.className = "lean"; track.replaceWith(lean); lean.append(track);
    let text = [0, 1], walkEnd = 1, line = [0, 1], lit = -1, y = window.scrollY, last = y, then = 0, asked = false, tired = 0, tilt = 0, wide = 0;
    const measure = () => {
      wide = root.clientWidth;
      measureHero(); measureRide();
      const vh = window.innerHeight, t = topOf(p), h = p.offsetHeight;
      text = [t - vh * 0.8, t + h - vh * 0.45]; walkEnd = hero.frame.offsetHeight - vh; line = [topOf(lean) - vh, topOf(lean) + 80];
      if (!NATIVE) links.forEach((l) => { l.range = l.measure(); l.at = -1; l.anims = l.els.flatMap((s) => all(s)).flatMap((el) => el.getAnimations().filter((a) => /^k-/.test(a.animationName || ""))); });
      ask();
    };
    const rate = (v) => { const a = track.getAnimations()[0] || run; if (a && a.updatePlaybackRate) a.updatePlaybackRate(v); };
    const frame = (now) => {
      asked = false; y = window.scrollY;
      const solid = y > walkEnd * 0.5; if (solid !== navSolid) { navSolid = solid; hero.nav.classList.toggle("solid", solid); }
      hero.hero.dataset.p = y > 20 ? "1" : "0"; // the desserts on the table wait while it is out of sight (src/hero.js)
      const n = Math.round(clamp((y - text[0]) / (text[1] - text[0])) * words.length);
      if (n !== lit) { lit = n; words.forEach((w, i) => w.classList.toggle("on", i < n)); }
      let moving = false;
      if (!NATIVE) links.forEach((l) => {
        const want = clamp((y - l.range[0]) / Math.max(1, l.range[1] - l.range[0]));
        if (l.at === want) return;
        l.at = l.at < 0 || Math.abs(want - l.at) < 0.0015 ? want : l.at + (want - l.at) * 0.55; // evens out the uneven steps of a finger
        if (l.at !== want) moving = true;
        l.anims.forEach((a) => { a.currentTime = l.at * 1000; });
      });
      // the moving line leans and hurries with the scroll
      if (y > line[0] && y < line[1] && now - then > 120) {
        const speed = (y - last) / Math.max(16, now - then); last = y; then = now;
        const to = Math.round(Math.max(-10, Math.min(10, -speed * 4))); if (to !== tilt) { tilt = to; lean.style.transform = `skewX(${to}deg)`; rate(1 + Math.min(6, Math.abs(speed) * 3)); }
        clearTimeout(tired); tired = setTimeout(() => { tilt = 0; lean.style.transform = ""; rate(1); }, 180);
      }
      if (moving) ask();
    };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(frame); } };
    window.addEventListener("scroll", ask, { passive: true });
    // measured again when the page's height or width changes (another language, a turned phone), not while the browser's bar slides
    let timer = 0, tall = 0;
    new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { if (Math.abs(document.body.offsetHeight - tall) > 2 || root.clientWidth !== wide) { measure(); tall = document.body.offsetHeight; } }, 200); }).observe(document.body);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure(); tall = document.body.offsetHeight;
  }

  return { split, walk, start: begin };
})();
