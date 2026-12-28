/* What every game shares: pictures, the score line, the start and result cards, best scores and the picture to share.
   A game is a file in src/games that calls SEREN_GAMES.add({ id, name, line, how, icon, unit, make(ui) }):
   make() builds the game in ui.stage and returns { start(mode), stop(), poster(p) }; it ends with ui.over({ score, ... }).
   Listeners, loops and timers made through ui end by themselves when the player leaves. */
window.SEREN_GAMES = (function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const D = window.SEREN_DAILY;
  const t = (s) => (window.serenT ? window.serenT(s) : s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ADDRESS = "saarukesh2005.github.io/seren-website/games.html";
  const list = [];
  const frame = $("play");

  /* ---------- pictures ---------- */
  const cache = new Map();
  const srcOf = (name) => `img/${name}.webp`;
  function pic(name) {
    if (!cache.has(name)) { const im = new Image(); im.decoding = "async"; im.src = srcOf(name); cache.set(name, im); }
    return cache.get(name);
  }
  const ready = (im) => im.complete && im.naturalWidth > 0;
  const load = (names) => Promise.all(names.map((n) => { const im = pic(n); return ready(im) ? im : new Promise((ok) => { im.addEventListener("load", () => ok(im)); im.addEventListener("error", () => ok(im)); }); }));
  // draws a picture into a square of the given size, around x, y
  function put(g, name, x, y, size, turn = 0) {
    const im = pic(name); if (!ready(im)) return;
    const k = size / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    if (!turn) { g.drawImage(im, x - w / 2, y - h / 2, w, h); return; }
    g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
  }
  // the logo, drawn from the shapes already in the page
  function logoPicture(id, colour) {
    const s = $(id), box = s.getAttribute("viewBox").split(" "), im = new Image();
    im.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}" width="${box[2]}" height="${box[3]}"><g color="${colour}" fill="${colour}">${s.innerHTML}</g></svg>`);
    im.ratio = box[2] / box[3];
    return im;
  }
  let logo;
  function drawLogo(g, x, y, height) {
    const [mark, ...word] = logo, gap = height * 0.17, tall = height * 1.7;
    let at = x - (tall * mark.ratio + gap * 2 + word.reduce((w, l) => w + l.ratio * height + gap, -gap)) / 2;
    g.drawImage(mark, at, y - tall / 2, tall * mark.ratio, tall);
    at += tall * mark.ratio + gap * 2;
    word.forEach((l) => { g.drawImage(l, at, y - height / 2, l.ratio * height, height); at += l.ratio * height + gap; });
  }

  /* ---------- small tools ---------- */
  const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const mixed = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const any = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not allowed here */ } };
  const bestKey = (id) => `seren-game-${id}-v1`;
  const bestOf = (id) => { try { return Number(localStorage.getItem(bestKey(id))) || 0; } catch (e) { return 0; } };
  const count = (n, unit) => `${n} ${n === 1 ? unit.replace(/s$/, "") : unit}`;

  /* ---------- one game at a time ---------- */
  let def = null, game = null, leave = [], mode, last = null, turn = 0;

  function makeUi() {
    const mine = ++turn, alive = () => mine === turn;
    const stage = $("gmStage");
    const ui = {
      stage, frame, t, esc, calm, pic, ready, load, put, srcOf, rnd, mixed, any, clamp, buzz, today: D.dayIndex(), alive,
      get state() { return frame.dataset.state; },
      on(el, type, fn, opt) { el.addEventListener(type, fn, opt); leave.push(() => el.removeEventListener(type, fn, opt)); },
      after(ms, fn) { const id = setTimeout(() => { if (alive()) fn(); }, ms); leave.push(() => clearTimeout(id)); return id; },
      wait: (ms) => new Promise((ok) => ui.after(ms, ok)),
      // fn(dt in seconds) before every frame; return false to rest until wake() is called
      loop(fn) {
        let id = 0, then = 0;
        const step = (now) => { id = 0; const dt = Math.min(0.04, (now - then) / 1000); then = now; if (alive() && fn(dt) !== false && !document.hidden) id = requestAnimationFrame(step); };
        const wake = () => { if (!id && alive() && !document.hidden) { then = performance.now(); id = requestAnimationFrame(step); } };
        ui.on(document, "visibilitychange", wake);
        leave.push(() => cancelAnimationFrame(id));
        wake();
        return wake;
      },
      // a canvas that fills the frame. size(w, h) is called at the start and whenever the frame changes
      canvas(size) {
        const c = document.createElement("canvas"), g = c.getContext("2d", { alpha: false });
        c.setAttribute("aria-hidden", "true"); stage.append(c);
        const fit = () => {
          const w = frame.clientWidth, h = frame.clientHeight, sharp = Math.min(2, window.devicePixelRatio || 1);
          if (!w || !h) return;
          c.width = Math.round(w * sharp); c.height = Math.round(h * sharp);
          g.setTransform(sharp, 0, 0, sharp, 0, 0); g.imageSmoothingQuality = "high";
          size(w, h);
        };
        const watch = new ResizeObserver(fit); watch.observe(frame); leave.push(() => watch.disconnect());
        return { g, fit };
      },
      // one big button over the canvas: tap(x, y), and move(x, y) / up() where a game needs them. Space and Enter tap too.
      pad(label, tap, move, up) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "gm-tap"; b.setAttribute("aria-label", label); stage.append(b);
        const at = (e) => { const r = frame.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        ui.on(b, "pointerdown", (e) => { if (!e.isPrimary || e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); try { b.setPointerCapture(e.pointerId); } catch (x) { /* the finger is gone */ } tap(...at(e)); });
        if (move) ui.on(b, "pointermove", (e) => { if (e.isPrimary) move(...at(e), e.buttons > 0 || e.pressure > 0); });
        if (up) { ui.on(b, "pointerup", up); ui.on(b, "pointercancel", up); }
        ui.on(document, "keydown", (e) => { if (ui.state === "play" && (e.key === " " || e.key === "Enter") && !e.target.closest("a,.lang-btn")) { e.preventDefault(); if (!e.repeat) tap(); } });
        if (up) ui.on(document, "keyup", (e) => { if (e.key === " " || e.key === "Enter") up(); });
        return b;
      },
      // the line at the top: { label, lives, time }, each only where the game has it
      hud(o) {
        shown = {};
        $("gmCount").hidden = o.label === undefined; $("gmCount").lastElementChild.textContent = o.label || "";
        $("gmLives").hidden = !o.lives; $("gmLives").innerHTML = "<i></i>".repeat(o.lives || 0);
        $("gmTime").hidden = !o.time;
        frame.style.removeProperty("--hud");
        ui.score(0); if (o.lives) ui.lives(o.lives); if (o.time) ui.time(o.time, o.time);
      },
      score(n) { put1("n", n, () => { $("gmCount").firstElementChild.textContent = n; }); },
      lives(n) { [...$("gmLives").children].forEach((el, i) => el.classList.toggle("gone", i >= n)); $("gmLives").setAttribute("aria-label", `${n} misses left`); },
      time(left, total) {
        put1("s", Math.max(0, Math.ceil(left)), (v) => { $("gmTime").lastElementChild.textContent = v; });
        put1("r", clamp(Math.round((1 - left / total) * 200) / 2, 0, 100), (v) => { $("gmTime").querySelectorAll("circle")[1].style.strokeDashoffset = v; });
      },
      ink(colour) { put1("ink", colour, () => frame.style.setProperty("--hud", colour)); },
      say(text, ms = 1100) {
        const el = $("gmSay"); el.textContent = text; el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ opacity: 0, transform: "translateY(14px) scale(.9)" }, { opacity: 1, transform: "none", offset: 0.18 }, { opacity: 1, transform: "none", offset: 0.75 }, { opacity: 0, transform: "translateY(-10px)" }], { duration: ms, easing: "ease-out" });
      },
      tell(text) {
        const el = $("gmTell"); el.innerHTML = `<span>${esc(text)}</span>`; el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none", offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1900 });
      },
      // the end: { score, title (instead of "12 points"), rank, note, dish (a menu item to show), brag (line on the picture), keep: false (no best score) }
      over(o) {
        if (!alive() || ui.state === "over") return;
        frame.dataset.state = "over";
        const before = bestOf(def.id), best = Math.max(before, o.score || 0);
        if (o.keep !== false && best > before) try { localStorage.setItem(bestKey(def.id), String(best)); } catch (e) { /* private window */ }
        last = o;
        $("gmRank").textContent = o.rank || "";
        $("gmScore").textContent = o.title || count(o.score, def.unit);
        $("gmNote").textContent = o.note || (o.keep === false ? "" : o.score > before && before ? "Your new best!" : `Your best is ${best}`);
        $("gmNote").hidden = !$("gmNote").textContent;
        const dish = o.dish || any(TODAY);
        $("gmToday").innerHTML = dish ? `<a href="menu.html"><img src="${srcOf(dish.pic)}" alt=""><span><b>${esc(dish.name)}</b><span>On today's menu</span></span><em>${dish.id && D.sizeGroup(dish.id) ? "from " : ""}₹${dish.price}</em></a>` : "";
        ui.after(o.wait === undefined ? 700 : o.wait, () => { $("gmEnd").hidden = false; $("gmScore").focus({ preventScroll: true }); if (game.ended) game.ended(); });
      },
      cardTop: () => frame.clientHeight - ($("gmEnd").hidden ? $("gmStart") : $("gmEnd")).offsetHeight - 16, // where the card begins, for games that show something above it
    };
    return ui;
  }
  let shown = {};
  const put1 = (key, value, set) => { if (shown[key] !== value) { shown[key] = value; set(value); } };

  // sweet things that can be ordered today, to end every game on the menu
  const PIC = new Map(window.SEREN_CATALOG.map((c) => [c.id, c.img]));
  const TODAY = D.items.filter((it) => it.on[D.dayIndex()] && it.price && (it.pic || PIC.get(it.id)) && !/Savoury|Pizza|drinks/i.test(it.group))
    .map((it) => ({ id: it.id, name: it.name, price: it.price, pic: `t-${it.pic || PIC.get(it.id)}` }));

  function start(m) {
    mode = m;
    $("gmEnd").hidden = true; frame.dataset.state = "play"; last = null;
    game.start(m);
  }
  function close() {
    turn++; leave.forEach((f) => f()); leave = [];
    if (game && game.stop) game.stop();
    game = def = null; $("gmStage").textContent = ""; $("gmPic").hidden = true;
  }
  function open(id) {
    close();
    def = list.find((x) => x.id === id) || null;
    document.body.classList.toggle("playing", !!def);
    $("games").hidden = !!def; frame.hidden = !def;
    const back = $("gmBack"); back.textContent = def ? "All games" : "Menu"; back.setAttribute("href", def ? "#" : "menu.html");
    if (!def) { showList(); return; }
    frame.dataset.state = "ready"; pic(def.icon); frame.dataset.game = id; $("gmEnd").hidden = true;
    frame.style.removeProperty("--hud");
    const best = bestOf(id);
    $("gmBest").textContent = best ? `Your best is ${best}` : "While you wait";
    $("gmName").textContent = def.name; $("gmHow").textContent = def.how; $("gmExtra").innerHTML = def.extra || "";
    $("gmPlay").innerHTML = (def.modes || [["", "Play"]]).map(([m, label], i) => `<button class="pill ${i ? "" : "fill"}" type="button" data-mode="${m}">${label}</button>`).join("");
    window.scrollTo(0, 0);
    const ui = makeUi();
    game = def.make(ui);
    if (!$("gmStage").querySelector("canvas")) { // games without a scene of their own show their dessert above the card
      ui.after(0, () => { // once the card has its final text, Tamil or English
      if (ui.cardTop() < 190) return; // no room for it
      const im = document.createElement("img"); im.className = "gm-hero"; im.alt = ""; im.src = srcOf(def.icon); im.style.height = `${Math.max(0, Math.min(300, ui.cardTop() - 36))}px`; im.style.top = `${Math.max(16, (ui.cardTop() - Math.min(300, ui.cardTop() - 36)) / 2)}px`; $("gmStage").append(im);
      });
    }
  }
  function showList() {
    $("gameList").innerHTML = list.map((x) => { const b = bestOf(x.id); return `<li><a href="#${x.id}"><img src="${srcOf(x.icon)}" alt="" loading="lazy" width="300" height="260"><b>${esc(x.name)}</b><span>${esc(x.line)}</span>${b ? `<em>Your best is ${b}</em>` : ""}</a></li>`; }).join("");
  }

  /* ---------- the picture to share: 1080 × 1920, the size of a story or status ---------- */
  let photo = null;
  function fit(p, text, x, y, most, px, weight, family) {
    do { p.font = `${weight} ${px}px ${family}`; px -= 2; } while (p.measureText(text).width > most && px > 16);
    p.fillText(text, x, y);
  }
  function arch(p) { // the lit arch of the shop, with the game's dessert in it
    p.fillStyle = "#e6d8cb"; p.fillRect(0, 0, 1080, 1920);
    const line = (r) => { p.beginPath(); p.moveTo(540 - r, 1660); p.lineTo(540 - r, 1010); p.arc(540, 1010, r, Math.PI, 0); p.lineTo(540 + r, 1660); };
    line(400); p.fillStyle = "#f8f3ea"; p.fill();
    [400, 426, 452].forEach((r) => { line(r); p.strokeStyle = "rgba(255,214,140,.6)"; p.lineWidth = 18; p.stroke(); p.strokeStyle = "#fffaf0"; p.lineWidth = 7; p.stroke(); });
    p.fillStyle = "#d9c7b2"; p.fillRect(0, 1660, 1080, 260);
  }
  function picture() {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    const p = c.getContext("2d", { alpha: false }); p.imageSmoothingQuality = "high";
    if (game.poster) game.poster(p, arch); else { arch(p); put(p, def.icon, 540, 1200, 640); }
    const css = getComputedStyle(document.body), serif = css.getPropertyValue("--display"), body = css.getPropertyValue("--body");
    p.fillStyle = "#F7F0DE"; p.beginPath(); if (p.roundRect) p.roundRect(60, 60, 960, 430, 48); else p.rect(60, 60, 960, 430); p.fill();
    drawLogo(p, 540, 146, 50);
    p.textAlign = "center"; p.fillStyle = "#405B67";
    fit(p, t(last.title || count(last.score, def.unit)), 540, 322, 860, 104, 500, serif);
    fit(p, `${t(def.name)} · ${t(last.brag || "Can you beat me?")}`, 540, 404, 860, 42, 400, body);
    p.fillStyle = "#F7F0DE"; p.fillRect(0, 1812, 1080, 108); p.fillStyle = "#24333B";
    fit(p, ADDRESS, 540, 1880, 980, 36, 700, body);
    return new Promise((done) => c.toBlob(done, "image/jpeg", 0.9));
  }
  async function openPicture() {
    const blob = await picture(); if (!blob || !def) return;
    if (photo) URL.revokeObjectURL(photo.url);
    photo = { file: new File([blob], `seren-${def.id}.jpg`, { type: "image/jpeg" }), url: URL.createObjectURL(blob) };
    $("gmPhoto").src = photo.url; $("gmSave").href = photo.url; $("gmSave").download = photo.file.name;
    let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [photo.file] }); } catch (e) { /* no sharing here */ }
    $("gmSend").hidden = !can; $("gmPic").hidden = false; $(can ? "gmSend" : "gmSave").focus({ preventScroll: true });
  }
  const closePicture = () => { $("gmPic").hidden = true; $("gmShare").focus({ preventScroll: true }); };

  function run() {
    logo = [logoPicture("mark", "#405B67"), ...[..."seren"].map((c) => logoPicture(`wl-${c}`, "#405B67"))];
    $("gmPlay").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) start(b.dataset.mode); });
    $("gmAgain").addEventListener("click", () => start(mode));
    $("gmShare").addEventListener("click", openPicture);
    $("gmClose").addEventListener("click", closePicture);
    $("gmSend").addEventListener("click", () => { navigator.share({ files: [photo.file], text: `${t(def.name)} · SEREN\nhttps://${ADDRESS}#${def.id}` }).catch(() => { /* closed without sharing */ }); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("gmPic").hidden) closePicture(); });
    // links between the list and the games change only the end of the address, so the phone's Back button works
    document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); const id = a.getAttribute("href").slice(1); try { history.pushState(null, "", id ? `#${id}` : location.pathname + location.search); } catch (x) { /* a preview without an address */ } open(id); } });
    window.addEventListener("popstate", () => open(location.hash.slice(1)));
    open(location.hash.slice(1));
  }
  return { add: (d) => list.push(d), run, open, list, srcOf, get game() { return game; } };
})();
