/* SEREN section animations. Content is fully visible without this file; it only adds movement. */
(function () {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.getElementById("nav");
  const hero = document.getElementById("hero");

  // Nav turns solid once the hero is behind us (works even without GSAP).
  const navObs = new IntersectionObserver(([e]) => nav.classList.toggle("solid", !e.isIntersecting), { rootMargin: "-80px 0px 0px 0px" });
  navObs.observe(hero);

  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  if (window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    window.serenLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const el = id.length > 1 && document.querySelector(id);
        if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -10, duration: 1.4 }); }
      }));
    // The page behind the order box must not scroll while it is open.
    document.addEventListener("seren:drawer", (e) => (e.detail.open ? lenis.stop() : lenis.start()));
  }

  /* ---------- hero ---------- */
  function heroIntro() {
    const letters = gsap.utils.toArray(".hero-word span");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    // the doors close, the S unrolls, the arc sweeps round it, the dot drops in, the letters rise
    tl.from(".hero .half.l", { xPercent: -105, duration: 1.1 })
      .from(".hero .half.r", { xPercent: 105, duration: 1.1 }, "<")
      .fromTo(".hero-mark .m-s", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power2.inOut", clearProps: "clipPath" }, "-=0.5")
      .from(".hero-mark .m-arc", { rotate: -120, opacity: 0, svgOrigin: "160 180", duration: 1.3, ease: "power3.out" }, "-=0.75")
      .from(".hero-mark .m-dot", { y: -140, opacity: 0, duration: 0.9, ease: "bounce.out" }, "-=0.85")
      .from(letters, { yPercent: 60, opacity: 0, duration: 1.1, stagger: 0.08 }, "-=0.75")
      .from(".hero .tag, .hero .cta", { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.08 }, "-=0.8")
      .from(".hero .floater img", { scale: 0, duration: 0.9, stagger: 0.08, ease: "back.out(2)" }, "-=1");

    // Scroll away: the doors part and the word opens with them.
    // Each floater has three layers so the three motions never fight:
    // .floater = scroll, .fl-p = pointer, img = idle bob + intro.
    const out = gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    const left = Number(document.querySelector(".hero-word").dataset.left || 2); // SE|REN in English, செ|ரென் in Tamil
    out.to(letters.slice(0, left), { xPercent: -14, ease: "none" }, 0)
      .to(letters.slice(left), { xPercent: 14, ease: "none" }, 0)
      .fromTo(".hero .half.l", { xPercent: 0 }, { xPercent: -30, ease: "none", immediateRender: false }, 0)
      .fromTo(".hero .half.r", { xPercent: 0 }, { xPercent: 30, ease: "none", immediateRender: false }, 0)
      .to(".hero .floater", { y: (i) => -120 - i * 60, rotate: (i) => (i % 2 ? 30 : -30), ease: "none" }, 0);

    const floaters = gsap.utils.toArray(".hero .floater").map((el) => {
      const inner = el.querySelector(".fl-p");
      return { d: Number(el.dataset.depth || 1), x: gsap.quickTo(inner, "x", { duration: 0.9, ease: "power3" }), y: gsap.quickTo(inner, "y", { duration: 0.9, ease: "power3" }) };
    });
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      floaters.forEach((f) => { f.x(nx * 60 * f.d); f.y(ny * 50 * f.d); });
    });
    gsap.utils.toArray(".hero .floater img").forEach((im, i) =>
      gsap.to(im, { rotate: i % 2 ? 10 : -10, y: -10, yoyo: true, repeat: -1, duration: 2.4 + i * 0.3, ease: "sine.inOut", delay: 1.6 + i * 0.2 }));

    wobble(letters);
  }

  /* letters squash and spring back when the pointer touches them */
  function wobble(els) {
    els.forEach((el) => el.addEventListener("pointerenter", () => {
      gsap.fromTo(el, { scaleY: 0.82, scaleX: 1.12 }, { scaleY: 1, scaleX: 1, duration: 0.9, ease: "elastic.out(1.2,0.35)", overwrite: "auto" });
    }));
  }

  // Splits text into whole letters as people see them (a Tamil letter with its vowel sign stays together).
  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const graphemes = (s) => (segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : [...s]);

  /* ---------- big headings rise letter by letter (whole words never split across lines) ---------- */
  function headings() {
    document.querySelectorAll(".head h2.display").forEach((h) => {
      const label = h.textContent.replace(/\s+/g, " ").trim();
      const walk = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((word) => {
              if (!word) return;
              if (!word.trim()) { frag.appendChild(document.createTextNode(" ")); return; }
              const w = document.createElement("span"); w.className = "wd";
              graphemes(word).forEach((ch) => { const s = document.createElement("span"); s.className = "ch"; s.style.display = "inline-block"; s.textContent = ch; w.appendChild(s); });
              frag.appendChild(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
        });
      };
      walk(h);
      h.setAttribute("aria-label", label);
      [...h.children].forEach((c) => c.setAttribute("aria-hidden", "true"));
      gsap.from(h.querySelectorAll(".ch"), {
        yPercent: 100, opacity: 0, rotate: 8, duration: 0.9, ease: "expo.out", stagger: 0.025,
        scrollTrigger: { trigger: h, start: "top 85%" },
      });
    });
  }

  /* ---------- intro: words light up as you read, numbers count up ---------- */
  function intro() {
    const p = document.querySelector("[data-words]");
    const words = [];
    [...p.childNodes].forEach((n) => {
      if (n.nodeType !== 3) { n.classList.add("w"); words.push(n); return; }
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); words.push(s);
      });
      n.replaceWith(frag);
    });
    p.classList.add("js-words");
    ScrollTrigger.create({
      trigger: p, start: "top 80%", end: "bottom 45%", scrub: true,
      onUpdate: (st) => { const k = Math.round(st.progress * words.length); words.forEach((w, i) => w.classList.toggle("on", i < k)); },
    });
    gsap.from(".intro .meta div", { y: 30, opacity: 0, stagger: 0.08, duration: 0.8, ease: "expo.out", scrollTrigger: { trigger: ".intro .meta", start: "top 90%" } });
    document.querySelectorAll("[data-count]").forEach((el) => {
      const n = { v: 0 }, end = Number(el.dataset.count);
      gsap.to(n, { v: end, duration: 1.6, ease: "power2.out", onUpdate: () => { el.textContent = String(Math.round(n.v)); }, scrollTrigger: { trigger: el, start: "top 92%" } });
    });
  }

  /* ---------- bomboloni: horizontal pinned rail ---------- */
  function bomboloni() {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 761px)", () => {
      const rail = document.getElementById("bombRail");
      const dist = () => rail.scrollWidth - window.innerWidth;
      const move = gsap.to(rail, {
        x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: "#bombPin", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.from("#bombRail .paper", { y: 120, rotate: (i) => (i % 2 ? 6 : -6), opacity: 0, stagger: 0.08, duration: 1, ease: "expo.out", scrollTrigger: { trigger: "#bombPin", start: "top 70%" } });
      // Cards sway gently as the rail travels.
      gsap.utils.toArray("#bombRail .paper").forEach((card, i) =>
        gsap.fromTo(card, { y: i % 2 ? -18 : 18 }, { y: i % 2 ? 18 : -18, ease: "none", scrollTrigger: { trigger: card, containerAnimation: move, start: "left right", end: "right left", scrub: true } }));
      // The doughnuts roll with the rail.
      gsap.utils.toArray("#bombRail .paper .ph").forEach((ph) =>
        gsap.fromTo(ph, { rotate: 16 }, { rotate: -16, ease: "none", scrollTrigger: { trigger: ph, containerAnimation: move, start: "left right", end: "right left", scrub: true } }));
    });
  }

  /* ---------- cookies roll in along the counter, then turn slowly as you scroll ---------- */
  function cookies() {
    gsap.utils.toArray(".cookie").forEach((c, i) => {
      const trigger = { trigger: c, start: "top 92%" };
      const from = i % 2 ? 1 : -1;
      gsap.from(c.querySelector(".disc"), { x: from * 260, opacity: 0, duration: 1.5, ease: "power3.out", delay: (i % 4) * 0.09, scrollTrigger: trigger });
      gsap.from(c.querySelector(".disc img"), { rotate: from * 300, duration: 1.7, ease: "power3.out", delay: (i % 4) * 0.09, scrollTrigger: trigger });
      gsap.from(c.querySelectorAll("h3, p, .addw"), { y: 24, opacity: 0, stagger: 0.07, duration: 0.7, ease: "expo.out", delay: 0.35 + (i % 4) * 0.09, scrollTrigger: trigger });
    });
  }

  /* ---------- illusory fruit: each one lands on the plate in its own way ---------- */
  function spinRing() {
    gsap.killTweensOf("#fruitView .ring");
    gsap.to("#fruitView .ring", { rotate: 360, duration: 40, repeat: -1, ease: "none" });
  }
  const FRUIT_MOVES = {
    // falls, squashes, rocks upright
    "fruit-pear": (tl, f) => tl.from(f, { y: -420, duration: 0.55, ease: "power2.in" })
      .to(f, { scaleY: 0.86, scaleX: 1.1, duration: 0.09, transformOrigin: "50% 100%" })
      .to(f, { scaleY: 1, scaleX: 1, duration: 0.7, ease: "elastic.out(1.1,0.4)" })
      .fromTo(f, { rotate: 9 }, { rotate: 0, duration: 1.1, ease: "elastic.out(1.2,0.25)" }, "<"),
    // swings in like a hanging bunch
    "fruit-banana": (tl, f) => tl.fromTo(f, { rotate: -75, y: -60, opacity: 0, transformOrigin: "50% -60%" }, { rotate: 0, y: 0, opacity: 1, duration: 1.7, ease: "elastic.out(1,0.38)" }),
    // a heavy thud that makes the plate jump
    "fruit-coconut": (tl, f, d) => tl.from(f, { y: -460, rotate: -14, duration: 0.5, ease: "power3.in" })
      .fromTo(d, { y: 12 }, { y: 0, duration: 0.8, ease: "elastic.out(1.4,0.3)" })
      .to(f, { keyframes: { y: [0, -34, 0, -9, 0] }, duration: 0.65, ease: "sine.out" }, "<"),
    // rolls in from the left
    "fruit-coffee": (tl, f) => tl.from(f, { x: -420, rotate: -540, duration: 1.25, ease: "power3.out" })
      .to(f, { keyframes: { rotate: [0, 10, -5, 0] }, duration: 0.8, ease: "sine.inOut" }),
    // rolls in from the right, goes too far and comes back
    "fruit-mango": (tl, f) => tl.from(f, { x: 420, rotate: 380, duration: 1.4, ease: "back.out(1.15)" }),
    // hops across the plate
    "fruit-blueberry": (tl, f) => tl.from(f, { x: -260, duration: 1.25, ease: "power1.out" })
      .from(f, { y: -260, duration: 1.25, ease: "bounce.out" }, "<").from(f, { rotate: -200, duration: 1.25, ease: "power2.out" }, "<"),
    // spins like a coin and settles
    "fruit-almond": (tl, f) => tl.fromTo(f, { rotationY: 900, scale: 0.5, opacity: 0, transformPerspective: 900 }, { rotationY: 0, scale: 1, opacity: 1, duration: 1.7, ease: "power3.out" }),
    // swells up berry by berry
    "fruit-raspberry": (tl, f) => tl.fromTo(f, { scale: 0, transformOrigin: "50% 90%" }, { keyframes: { scale: [0, 0.45, 0.38, 0.78, 0.7, 1.08, 1] }, duration: 1.3, ease: "sine.inOut" }),
    // two halves close into a pod
    "fruit-cocoa": (tl, f, d) => {
      const other = f.cloneNode(); other.alt = ""; other.className = "half"; d.appendChild(other);
      tl.fromTo(f, { x: -170, rotate: -34, opacity: 0, clipPath: "inset(0% 50% 0% 0%)" }, { x: 0, rotate: 0, opacity: 1, duration: 0.95, ease: "power4.in" }, 0)
        .fromTo(other, { x: 170, rotate: 34, opacity: 0, clipPath: "inset(0% 0% 0% 50%)" }, { x: 0, rotate: 0, opacity: 1, duration: 0.95, ease: "power4.in" }, 0)
        .set(f, { clipPath: "none" }).add(() => other.remove())
        .fromTo(f, { scale: 1.1 }, { scale: 1, duration: 0.8, ease: "elastic.out(1.2,0.35)" });
    },
    // rattles in its shell
    "fruit-peanut": (tl, f) => tl.from(f, { scale: 0.7, opacity: 0, duration: 0.35, ease: "power2.out" })
      .to(f, { keyframes: { x: [0, -16, 15, -12, 11, -6, 5, 0], rotate: [0, -7, 7, -5, 5, -3, 2, 0] }, duration: 0.8, ease: "none" }),
  };
  let fruitTl;
  function fruitIn(id) {
    const v = document.getElementById("fruitView");
    const f = v.querySelector("img"), dish = v.querySelector(".dish");
    if (fruitTl) fruitTl.kill();
    const tl = fruitTl = gsap.timeline();
    const move = f && FRUIT_MOVES[id];
    if (move) move(tl, f, dish); else tl.from(v.querySelector("img, .blob"), { y: 60, opacity: 0, duration: 0.8, ease: "expo.out" });
    tl.from(v.querySelector(".shade"), { scale: 0.2, opacity: 0, duration: 0.7, ease: "power2.out" }, 0.25)
      .from(v.querySelectorAll(".layers li"), { y: 18, opacity: 0, stagger: 0.12, duration: 0.6, ease: "expo.out" }, 0.75);
  }
  function fruit() {
    const first = () => fruitIn(document.querySelector('#fruitList [aria-selected="true"]').id.slice(4));
    gsap.from("#fruitView", { opacity: 0, duration: 0.6, scrollTrigger: { trigger: "#fruitView", start: "top 80%", onEnter: first } });
    spinRing();
    gsap.from("#fruitList button", { x: 60, opacity: 0, stagger: 0.05, duration: 0.8, ease: "expo.out", scrollTrigger: { trigger: "#fruitList", start: "top 85%" } });
    document.addEventListener("seren:fruit", (e) => { fruitIn(e.detail.id); spinRing(); });
  }

  /* ---------- entremets: layers slide in from both sides, then the finished cake is glazed from the top ---------- */
  let cakeTl;
  function stackCake() {
    if (cakeTl) cakeTl.progress(1).kill();
    const layers = gsap.utils.toArray("#cakeStack .layer").reverse();
    cakeTl = gsap.timeline()
      .from(layers, { x: (i) => (i % 2 ? 240 : -240), opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.13 })
      .fromTo("#cakeStack", { scaleY: 0.9, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.7, ease: "elastic.out(1.1,0.4)" }, "-=0.25")
      .from("#cakeStack .layer span", { x: -14, opacity: 0, duration: 0.45, stagger: 0.07 }, "-=0.6")
      .fromTo("#entPic img", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power2.inOut", clearProps: "clipPath" }, 0.15);
  }
  function entremets() {
    ScrollTrigger.create({ trigger: "#cake", start: "top 75%", once: true, onEnter: stackCake });
    gsap.to("#cakeStack", { rotateX: 4, rotateY: -8, scrollTrigger: { trigger: "#entremets", start: "top bottom", end: "bottom top", scrub: true } });
    document.addEventListener("seren:cake", stackCake);
  }

  /* ---------- pastry: every kind arrives in its own way ---------- */
  const PASTRY_MOVES = [
    ["croissant", { rotate: -28, y: 90, scale: 0.8, duration: 1.1, ease: "back.out(1.5)" }], // unrolls
    ["choux", { scaleY: 0.25, scaleX: 0.8, transformOrigin: "50% 90%", duration: 1.3, ease: "elastic.out(1,0.45)" }], // puffs up in the oven
    ["fleurs", { rotate: -170, scale: 0.3, duration: 1.4, ease: "expo.out" }], // opens like a flower
    ["madeleine", { x: -110, rotate: -18, duration: 1, ease: "power3.out" }], // tipped out of the mould
    ["toast", { y: 190, duration: 0.9, ease: "back.out(2)" }], // jumps out of the toaster
    ["ent", { y: -60, scale: 1.12, duration: 1, ease: "power3.out" }], // set down on the plate
  ];
  function pastry() {
    gsap.utils.toArray(".pcard").forEach((card, i) => {
      const move = PASTRY_MOVES.find(([kind]) => card.dataset.pid.startsWith(kind)) || PASTRY_MOVES[5];
      const at = { delay: (i % 3) * 0.12, scrollTrigger: { trigger: card, start: "top 85%" } };
      gsap.from(card.querySelector(".ph img:not(.alt)"), { ...move[1], opacity: 0, clearProps: "transform,opacity", ...at });
      gsap.from(card.querySelectorAll(".row, p"), { y: 20, opacity: 0, stagger: 0.08, duration: 0.7, ease: "expo.out", ...at });
    });
  }

  /* ---------- gelato cups are set down on the counter ---------- */
  function scoopsIn() {
    gsap.from("#scoops .cup, #scoops .drop", { y: -70, rotate: (i) => (i % 2 ? 9 : -9), opacity: 0, transformOrigin: "50% 100%", duration: 1.1, ease: "elastic.out(1,0.6)", stagger: 0.05, clearProps: "transform,opacity" });
    gsap.from("#scoops .cone, #scoops h3, #scoops .addw", { opacity: 0, y: 16, duration: 0.5, stagger: 0.02, clearProps: "transform,opacity" });
  }
  function gelato() {
    ScrollTrigger.create({ trigger: "#scoops", start: "top 80%", once: true, onEnter: scoopsIn });
    document.addEventListener("seren:scoops", () => { if (ScrollTrigger.isInViewport(document.getElementById("scoops"))) scoopsIn(); });
    gsap.from(".g-facts div", { y: 40, opacity: 0, stagger: 0.1, duration: 0.8, ease: "expo.out", scrollTrigger: { trigger: ".g-facts", start: "top 90%" } });
  }

  /* ---------- chocolates float, drips stretch as they arrive ---------- */
  function chocolates() {
    gsap.from(".bonbon", { y: 120, opacity: 0, rotate: (i) => (i % 2 ? 20 : -20), stagger: 0.1, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: "#bonbons", start: "top 85%" } });
    gsap.utils.toArray(".bonbon .bob").forEach((im, i) => gsap.to(im, { y: -14, duration: 2 + i * 0.3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: i * 0.2 }));
    gsap.from(".truffle", { y: 60, opacity: 0, stagger: 0.15, duration: 1, ease: "expo.out", scrollTrigger: { trigger: "#truffles", start: "top 88%" } });
    gsap.utils.toArray(".drip svg").forEach((svg) =>
      gsap.fromTo(svg, { scaleY: 0.35, transformOrigin: "50% 0%" }, { scaleY: 1.15, ease: "none", scrollTrigger: { trigger: svg.closest("section"), start: "top bottom", end: "top 30%", scrub: true } }));
  }

  /* ---------- kitchen ---------- */
  function kitchen() {
    gsap.from(".slab-card", { y: 90, opacity: 0, rotate: (i) => (i % 2 ? 2 : -2), stagger: 0.1, duration: 1, ease: "expo.out", scrollTrigger: { trigger: "#slabs", start: "top 85%" } });
    gsap.utils.toArray(".slab-card .ph img").forEach((im, i) =>
      gsap.from(im, { rotate: i % 2 ? 80 : -80, scale: 0.7, duration: 1.4, ease: "power3.out", clearProps: "transform", scrollTrigger: { trigger: im.closest(".slab-card"), start: "top 88%" } })); // plates spin onto the table
    gsap.from("#kmenu li", { x: -30, opacity: 0, stagger: 0.025, duration: 0.6, ease: "expo.out", scrollTrigger: { trigger: "#kmenu", start: "top 85%" } });
  }

  /* ---------- footer letters bounce up and wobble on hover ---------- */
  function footer() {
    const letters = gsap.utils.toArray("footer .big span");
    gsap.from(letters, { yPercent: 90, duration: 1, ease: "back.out(1.8)", stagger: 0.06, scrollTrigger: { trigger: "footer", start: "top 85%" } });
    wobble(letters);
  }

  /* ---------- the room: the camera drifts back, the card settles ---------- */
  function room() {
    gsap.fromTo(".room-pic img", { scale: 1.18, yPercent: -4 }, { scale: 1.02, yPercent: 4, ease: "none", scrollTrigger: { trigger: "#room", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(".room-card", { y: 60, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: "#room", start: "top 45%" } });
    gsap.from(".visit-pic img", { scale: 1.15, ease: "none", scrollTrigger: { trigger: ".visit-pic", start: "top bottom", end: "bottom 40%", scrub: true } });
  }

  heroIntro(); room(); headings(); intro(); bomboloni(); cookies(); fruit(); entremets(); pastry(); gelato(); chocolates(); kitchen(); footer();

  // Re-measure trigger points once images have loaded and changed the page height.
  let refreshTimer;
  const refreshSoon = () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 200); };
  document.querySelectorAll("img").forEach((im) => { if (!im.complete) im.addEventListener("load", refreshSoon, { once: true }); });
  window.addEventListener("load", refreshSoon);
})();
