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
  // With a mouse Lenis already smooths the scrolling; a finger scrolls directly, so there the movement follows softly.
  const FOLLOW = window.Lenis && window.matchMedia("(pointer: fine)").matches ? true : 0.4;
  // Endless movements only run while they can be seen.
  const whileSeen = (el, tween) => { tween.pause(); new IntersectionObserver(([e]) => tween.paused(!e.isIntersecting), { rootMargin: "80px" }).observe(el); };

  // Phones and tablets: a finger must move the page directly. Lenis listens to every touch and makes the browser wait for it,
  // so it only runs with a mouse; phones also get their own, lighter movements (onPhone).
  const TOUCH = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

  /* ---------- smooth scroll ---------- */
  if (TOUCH) {
    document.querySelectorAll('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href"), el = id.length > 1 && document.querySelector(id);
        if (el) { e.preventDefault(); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 10, behavior: "smooth" }); }
      }));
  } else if (window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    window.serenLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    document.querySelectorAll('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const el = id.length > 1 && document.querySelector(id);
        if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -10, duration: 1.4 }); }
      }));
    // The page behind the order box must not scroll while it is open.
    document.addEventListener("seren:drawer", (e) => (e.detail.open ? lenis.stop() : lenis.start()));
  }

  /* ---------- hero: the arch lights up, then scrolling walks through it into the room ---------- */
  function heroIntro() {
    const letters = gsap.utils.toArray(".hero-word > *");
    const neon = gsap.utils.toArray(".h-neon i");
    hero.classList.add("walk");
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    // the sign flickers on, line by line, the letters rise behind it and the table is set
    neon.forEach((line, i) => tl.fromTo(line, { opacity: 0 }, { keyframes: { opacity: [0, 0.8, 0.15, 1] }, duration: 0.55, ease: "none" }, 0.1 + i * 0.16));
    tl.from(".h-room", { opacity: 0, duration: 0.9, ease: "power2.out" }, 0.2)
      .from(letters, { yPercent: 45, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.3)
      .from(".h-table", { y: 160, opacity: 0, duration: 1 }, 0.45)
      .fromTo("#hMark .m-s", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power2.inOut", clearProps: "clipPath" }, 0.6)
      .from("#hMark .m-arc", { rotate: -150, opacity: 0, svgOrigin: "160 180", duration: 1.2, ease: "power3.out" }, 0.9)
      .from("#hMark .m-dot", { y: -110, opacity: 0, duration: 0.8, ease: "bounce.out" }, 1.1)
      .from(".h-copy > *, .h-pick button", { y: 18, opacity: 0, duration: 0.8, stagger: 0.05, clearProps: "transform,opacity" }, 0.9);

    const left = Number(document.querySelector(".hero-word").dataset.left || 2); // SE|REN in English, செ|ரென் in Tamil
    // The logo's flight: it grows in the middle of the room, turning once, then lands at the top of the welcome card.
    const mark = document.getElementById("hMark"), card = hero.querySelector(".room-card"), seat = hero.querySelector(".rc-mark");
    // the opening and the scrolling each move their own layer of the arc and the dot, so they never fight
    const layer = (sel) => { const el = mark.querySelector(sel), g = document.createElementNS("http://www.w3.org/2000/svg", "g"); el.replaceWith(g); g.append(el); return g; };
    const arc = layer(".m-arc"), dot = layer(".m-dot");
    const box = () => ({ x: hero.clientWidth / 2, y: mark.parentNode.offsetTop + parseFloat(getComputedStyle(mark).top) + mark.clientHeight / 2 });
    const landX = () => card.offsetLeft + seat.offsetLeft + seat.offsetWidth / 2 - box().x;
    const landY = () => card.offsetTop + seat.offsetTop + seat.offsetHeight / 2 - box().y;
    const nearNav = (st) => { nav.classList.toggle("solid", st.progress > 0.5); hero.dataset.p = st.progress.toFixed(2); };
    // The browser itself holds the opening screen in place (position: sticky), which does not shake on phones as a scripted pin does.
    const frame = document.createElement("div"); frame.className = "hero-frame"; hero.replaceWith(frame); frame.append(hero);
    if (TOUCH) walkOnPhone(); else walkThrough();

    // Phones: only layers that move or fade, nothing that has to be painted again while the finger scrolls.
    function walkOnPhone() {
      const walk = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: frame, start: "top top", end: () => `+=${frame.offsetHeight - hero.offsetHeight}`, scrub: 0.15, invalidateOnRefresh: true, onUpdate: nearNav, onLeaveBack: nearNav } });
      walk.to(".h-room", { scale: 1.7, duration: 0.5, ease: "power1.in", transformOrigin: "50% 43%" }, 0) // the middle of the arch
        .to(".h-neon", { scale: 1.7, duration: 0.5, ease: "power1.in", transformOrigin: "50% 60%" }, 0)
        .to(".h-neon", { opacity: 0, duration: 0.3 }, 0.06)
        .fromTo(".h-full", { opacity: 0, scale: 1.14 }, { opacity: 1, scale: 1, duration: 0.42 }, 0.16)
        .fromTo(letters.slice(0, left), { xPercent: 0, opacity: 1 }, { xPercent: -60, opacity: 0, duration: 0.32, immediateRender: false }, 0)
        .fromTo(letters.slice(left), { xPercent: 0, opacity: 1 }, { xPercent: 60, opacity: 0, duration: 0.32, immediateRender: false }, 0)
        .to(".h-copy, .h-pick", { autoAlpha: 0, y: 30, duration: 0.16 }, 0)
        .to(".h-table", { yPercent: 130, duration: 0.42, ease: "power1.in" }, 0.03)
        .to(".h-dish", { yPercent: 230, duration: 0.42, ease: "power1.in" }, 0.03).set(".h-dish", { autoAlpha: 0 }, 0.46)
        .to(mark, { scale: 1.7, y: () => hero.clientHeight * 0.36 - box().y, duration: 0.42, ease: "power1.inOut" }, 0.02)
        .fromTo(".room-card", { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out" }, 0.54)
        .to(mark, { scale: () => seat.offsetHeight / mark.clientHeight, x: landX, y: landY, duration: 0.34, ease: "power1.inOut" }, 0.5)
        .set(mark, { autoAlpha: 0 }, 0.86).set(seat, { visibility: "visible" }, 0.86).to({}, { duration: 0.14 }, 0.86);
    }
    function walkThrough() {
      const walk = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: frame, start: "top top", end: () => `+=${frame.offsetHeight - hero.offsetHeight}`, scrub: FOLLOW, invalidateOnRefresh: true, onUpdate: nearNav, onLeaveBack: nearNav } });
      walk.to(".h-room", { "--k": 1, duration: 0.6, ease: "power1.in" }, 0)
        .to(".h-neon", { scale: 1.6, opacity: 0, duration: 0.32, transformOrigin: "50% 70%" }, 0)
        .to(".h-room .sharp", { opacity: 1, duration: 0.4 }, 0.16)
        .fromTo(letters.slice(0, left), { xPercent: 0, opacity: 1 }, { xPercent: -70, opacity: 0, duration: 0.36, immediateRender: false }, 0)
        .fromTo(letters.slice(left), { xPercent: 0, opacity: 1 }, { xPercent: 70, opacity: 0, duration: 0.36, immediateRender: false }, 0)
        .to(".h-copy, .h-pick", { autoAlpha: 0, y: 30, duration: 0.16 }, 0)
        .to(".h-table", { yPercent: 130, duration: 0.45, ease: "power1.in" }, 0.04)
        .to(".h-dish", { scale: 1.5, yPercent: 60, transformOrigin: "50% 100%", duration: 0.4, ease: "power1.in" }, 0.04)
        .to(".h-dish", { autoAlpha: 0, duration: 0.12 }, 0.32)
        .fromTo(".room-card", { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.28, ease: "power2.out" }, 0.56)
        .to(mark, { scale: 2.6, y: () => hero.clientHeight * 0.42 - box().y, duration: 0.42, ease: "power2.inOut" }, 0.02)
        .to(arc, { rotate: 360, svgOrigin: "160 180", duration: 0.82, ease: "power1.inOut" }, 0.02)
        .to(dot, { keyframes: { y: [0, -46, 0, -20, 0] }, duration: 0.5, ease: "sine.inOut" }, 0.3)
        .to(mark, { scale: () => seat.offsetHeight / mark.clientHeight, x: landX, y: landY, duration: 0.34, ease: "power2.inOut" }, 0.5)
        .set(mark, { autoAlpha: 0 }, 0.86)
        .set(seat, { visibility: "visible" }, 0.86)
        .to({}, { duration: 0.14 }, 0.86);
    }

    // the wall, the word and the dessert sit at different depths under the pointer
    if (window.matchMedia("(pointer: fine)").matches) {
      const to = (el, amount) => ({ amount, x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3" }) });
      const layers = [to(".hero-word", -22), to(".h-table", 16), to(".h-dish", 26)];
      hero.addEventListener("pointermove", (e) => { const nx = e.clientX / window.innerWidth - 0.5; layers.forEach((l) => l.x(nx * l.amount)); });
    }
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
      gsap.to(n, { v: end, duration: 1.6, ease: "power2.out", onUpdate: () => { const t = String(Math.round(n.v)); if (el.textContent !== t) el.textContent = t; }, scrollTrigger: { trigger: el, start: "top 92%" } });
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
        scrollTrigger: { trigger: "#bombPin", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: FOLLOW, invalidateOnRefresh: true, anticipatePin: 1 },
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
    gsap.from("#fruitList button", { x: 60, opacity: 0, stagger: 0.05, duration: 0.8, ease: "expo.out", scrollTrigger: { trigger: "#fruitList", start: "top 85%" } });
    document.addEventListener("seren:fruit", (e) => { fruitIn(e.detail.id); });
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
    gsap.utils.toArray(".bonbon .bob").forEach((im, i) => whileSeen(im.parentNode, gsap.to(im, { y: -14, duration: 2 + i * 0.3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: i * 0.2 })));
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

  function visit() {
    gsap.from(".visit-pic img", { scale: 1.15, ease: "none", scrollTrigger: { trigger: ".visit-pic", start: "top bottom", end: "bottom 40%", scrub: true } });
  }

  /* ---------- phones: each kind still arrives in its own way, but as one short movement of its own ----------
     Everything stands in its place from the start. A movement begins just before its dessert comes into view, and is left out
     when a fast swipe is already past it, so nothing is ever missing or jumps. */
  function onPhone() {
    const KINDS = [
      [".cookie .disc", "roll"], [".slab-card .ph img", "spin"], [".pcard .ph img:not(.alt)", "puff"], [".scoop .cup, .scoop .drop", "drop"],
      [".truffle > img, .bonbon .bob, .paper .ph", "puff"], ["#fruitView .dish img, #entPic img", "drop"], ["#fruitList button, #entTabs button", "side"],
      [".head h2, .intro p, .intro .meta div, .td-g, .g-facts div, #kmenu > div, .slab-card .body", "rise"],
    ];
    const start = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      start.unobserve(e.target);
      if (e.boundingClientRect.top > window.innerHeight * 0.8) e.target.dataset.in = e.target.arrives;
    }), { rootMargin: "0px 0px 6% 0px" });
    const near = new IntersectionObserver((seen) => seen.forEach((e) => { // pictures are fetched well before the finger gets there
      if (e.isIntersecting) { near.unobserve(e.target); e.target.loading = "eager"; }
    }), { rootMargin: "2400px 0px" });
    const watch = (root) => {
      KINDS.forEach(([sel, how]) => root.querySelectorAll(sel).forEach((el) => { el.arrives = how; start.observe(el); }));
      root.querySelectorAll('img[loading="lazy"]').forEach((im) => near.observe(im));
    };
    watch(document);
    const again = (sel, how) => document.querySelectorAll(sel).forEach((el) => { el.dataset.in = how; }); // after a tap on another flavour
    document.addEventListener("seren:fruit", (e) => fruitIn(e.detail.id));
    document.addEventListener("seren:cake", () => again("#entPic img, #cakeStack .layer", "drop"));
    document.addEventListener("seren:scoops", () => watch(document.getElementById("scoops")));
  }

  heroIntro();
  if (TOUCH) onPhone(); else { headings(); intro(); bomboloni(); cookies(); fruit(); entremets(); pastry(); gelato(); chocolates(); kitchen(); visit(); footer(); }

  // Pictures keep their place before they load, so trigger points are only re-measured when the page's height really
  // changes (another language, more gelato, a closed day), and never in the middle of a scroll: that is what stutters.
  let height = 0, timer = 0;
  const measure = () => {
    if (Math.abs(document.body.offsetHeight - height) < 2) return;
    if (ScrollTrigger.isScrolling()) { timer = setTimeout(measure, 250); return; }
    ScrollTrigger.refresh(); height = document.body.offsetHeight;
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(measure, 200); };
  new ResizeObserver(soon).observe(document.body);
  window.addEventListener("load", soon);
})();
