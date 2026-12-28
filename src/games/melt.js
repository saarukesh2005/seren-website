/* "Before it melts": gelato swings above the SEREN cup, a tap drops it, and the tower grows out of the shop, through the
   clouds, to a cookie moon. One minute, three misses. The swirls are cut from the cup drawings (tools/game_pictures.py). */
window.SEREN_GAMES.add({
  id: "melt", name: "Before it melts", line: "Stack gelato up to the cookie moon", icon: "gelato-strawberry", unit: "scoops",
  how: "Stack our gelato as high as you can in one minute. Tap to drop each scoop. Miss three and it is over.",
  make(ui) {
  "use strict";
  const { t, calm, pic, ready, rnd, mixed, buzz } = ui;
  const D = window.SEREN_DAILY, M = window.SEREN_MENU;

  /* ---------- the rules ---------- */
  const TIME = 60, MOST_TIME = 90, LIVES = 3;
  const PERFECT = 0.09, HOLDS = 0.46; // how far off centre a scoop may land, in scoop widths
  const RANKS = [[0, "A small treat"], [6, "Double scoop"], [12, "Gelato maker"], [18, "Master of the cup"], [26, "Moon walker"]];
  const PLACES = [[8, "Through the roof!"], [15, "Above the clouds!"], [26, "The cookie moon!"], [38, "Out in sweet space!"]]; // scoops needed

  /* ---------- flavours: mostly what is on the menu today ---------- */
  const today = ui.today;
  const FLAVOURS = ["signature", "classic", "sorbet"].flatMap((kind) => M.gelato[kind].filter((f) => f[3]).map(([name, colour, , img]) => {
    const id = window.serenGelatoId(kind, name), when = D.when(id, today);
    return { id, name: kind === "sorbet" && !/^sorbetto/i.test(name) ? `${name} sorbet` : name, colour, pic: img.replace("gelato-", "g-"), cup: img, on: !!(when && when.today), price: D.priceOf(id) };
  }));
  const CHOICE = [...FLAVOURS.filter((f) => f.on), ...mixed(FLAVOURS.filter((f) => !f.on)).slice(0, 7)];
  CHOICE.forEach((f) => pic(f.pic));
  let bag = [];
  function nextFlavour(last) {
    if (!bag.length) bag = mixed(CHOICE);
    const f = bag.pop();
    return f === last && bag.length ? nextFlavour(last) : f;
  }

  /* ---------- the scene. Lengths are in scoop widths, heights count up from the table ---------- */
  const SH = 292 / 360, STEP = 0.47, CUP = 560 / 428, RIM = 0.87; // swirl height, tower growth per scoop, cup picture width, height of the first swirl's underside
  const bottomOf = (k) => RIM + k * STEP;
  const ROOF = 5.1;
  // colour of the air by height: cream room, peach evening, powder-blue sky, slate dusk, night
  const AIR = [[0, 239, 237, 231], [4.6, 230, 216, 203], [6.4, 196, 208, 219], [10, 155, 177, 198], [13.5, 64, 91, 103], [18, 36, 51, 59], [60, 22, 32, 40]];
  function air(y) {
    let i = 1; while (i < AIR.length - 1 && y > AIR[i][0]) i++;
    const a = AIR[i - 1], b = AIR[i], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
    return `rgb(${[1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * k)).join(",")})`;
  }
  const STARS = Array.from({ length: 90 }, (_, i) => [rnd(i) * 12 - 6, 11 + rnd(i + 500) * 26, 0.008 + rnd(i + 900) * 0.014]);
  const CLOUDS = [[-1.5, 6.5, 1.7], [1.7, 7.5, 2.1], [-2.5, 8.7, 2.4], [0.9, 9.6, 1.6], [2.8, 10.4, 2.2], [-1.4, 11.1, 1.9]];
  const SKY = [["s-cookie-seasalt", 1.05, 14.2, 1.5], ["s-bonbon-caramel", -1.15, 17.4, 0.8], ["s-bonbon-almond", 1.2, 20.2, 0.9], ["s-fruit-mango", -1.1, 23.2, 1], ["s-cookie-triple", 1.1, 27, 1.2]];

  const S = { state: "ready", tower: [], hang: null, fall: null, lost: [], bits: [], time: TIME, played: 0, lives: LIVES, perfect: 0, run: 0, swing: 0, wobble: 0, clock: 0, cam: { x: 0, y: 0, z: 1 }, hit: 0, place: 0 };

  const topX = () => (S.tower.length ? S.tower[S.tower.length - 1].x : 0);
  // the taller the tower, the more it sways
  function sway(k) {
    if (calm || !k) return 0;
    const n = S.tower.length, reach = Math.min(0.3, 0.007 * n) + S.wobble * 0.12;
    return reach * Math.pow(k / Math.max(1, n - 1), 1.7) * Math.sin(S.clock * 1.9);
  }
  const hangAt = () => ({ x: topX() + Math.sin(S.swing) * Math.min(1.15, 0.8 + S.tower.length * 0.02), y: bottomOf(S.tower.length) + 0.98 });

  function swirl(g, f, x, y, turn, wide = 1, tall = 1) { // x, y = middle of its underside
    const im = pic(f.pic);
    g.save(); g.translate(x, -y); g.rotate(turn); g.scale(wide, tall);
    if (ready(im)) g.drawImage(im, -0.5, -SH, 1, SH);
    else { g.fillStyle = f.colour; g.beginPath(); g.ellipse(0, -0.28, 0.48, 0.28, 0, 0, 7); g.fill(); }
    g.restore();
  }
  function drip(g, f, k, melt) {
    for (let i = 0; i < 2; i++) {
      const r = rnd(k * 7 + i), long = Math.max(0, melt * 1.5 - r) * 0.26;
      if (long < 0.02) continue;
      const x = (rnd(k * 3 + i * 11) - 0.5) * 0.62;
      g.strokeStyle = f.colour; g.lineCap = "round"; g.lineWidth = 0.05;
      g.beginPath(); g.moveTo(x, -0.05); g.lineTo(x, long); g.stroke();
      g.beginPath(); g.fillStyle = f.colour; g.arc(x, long, 0.036, 0, 7); g.fill();
    }
  }

  function draw(g, w, h, unit, cam, ground, live) {
    const z = unit * cam.z, floor = h * ground, up = (sy) => cam.y + (floor - sy) / z; // height shown at a line of the screen
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 6; i++) sky.addColorStop(i / 6, air(up((h * i) / 6)));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const low = up(h), high = up(0), half = w / z / 2;
    g.save(); g.translate(w / 2 - cam.x * z, floor + cam.y * z); g.scale(z, z);
    const L = cam.x - half - 1, R = cam.x + half + 1;

    if (low < ROOF + 1) { // the room: skirting, lit arch, lamps, ceiling and roof
      g.fillStyle = "#e3d9cb"; g.fillRect(L, -0.42, R - L, 9);
      g.fillStyle = "rgba(36,51,59,.08)"; g.fillRect(L, -0.42, R - L, 0.04);
      const arch = (r) => { g.beginPath(); g.moveTo(-r, -0.42); g.lineTo(-r, -2.75); g.arc(0, -2.75, r, Math.PI, 0); g.lineTo(r, -0.42); };
      arch(1.12); g.fillStyle = "#f8f3ea"; g.fill();
      g.lineCap = "butt";
      [1.12, 1.2, 1.28].forEach((r) => { arch(r); g.strokeStyle = "rgba(255,214,140,.5)"; g.lineWidth = 0.05; g.stroke(); g.strokeStyle = "#fffaf0"; g.lineWidth = 0.02; g.stroke(); });
      [-1.85, 1.85].forEach((x) => {
        g.strokeStyle = "#405B67"; g.lineWidth = 0.012; g.beginPath(); g.moveTo(x, -ROOF); g.lineTo(x, -3.5); g.stroke();
        g.fillStyle = "#f6e6c9"; g.beginPath(); g.ellipse(x, -3.44, 0.42, 0.11, 0, 0, 7); g.fill();
      });
      g.fillStyle = "#405B67"; g.fillRect(L, -ROOF - 0.12, R - L, 0.12);
      g.fillStyle = "#9BB1C6"; g.fillRect(L, -ROOF - 0.3, R - L, 0.18);
      g.fillStyle = "#405B67"; g.fillRect(L, -ROOF - 0.34, R - L, 0.04);
    }
    if (high > 11) { g.fillStyle = "#fff7e6"; STARS.forEach(([x, y, r]) => { if (y > low && y < high) { g.beginPath(); g.arc(x, -y, r, 0, 7); g.fill(); } }); }
    if (high > 12) SKY.forEach(([name, x, y, size]) => {
      if (y + size < low || y - size > high) return;
      const im = pic(name); if (!ready(im)) return;
      const tall = (size * im.naturalHeight) / im.naturalWidth;
      g.save(); g.translate(x, -y); if (!calm) g.rotate(Math.sin(S.clock * 0.3 + y) * 0.12); g.drawImage(im, -size / 2, -tall / 2, size, tall); g.restore();
    });
    if (high > 5.5 && low < 12.5) { // clouds of whipped cream
      const im = pic("g-fior-di-latte");
      if (ready(im)) CLOUDS.forEach(([x, y, size], i) => { if (y + size > low && y < high) g.drawImage(im, x - size / 2 + (calm ? 0 : Math.sin(S.clock * 0.2 + i) * 0.12), -y - size * SH * 0.62, size, size * SH * 0.62); });
    }

    if (low < 1.5) { // the café table
      const wood = g.createLinearGradient(-0.4, 0, 0.4, 0);
      [[0, "#a5825b"], [0.3, "#dcbc92"], [0.62, "#cfab7f"], [1, "#8f6c47"]].forEach(([k, c]) => wood.addColorStop(k, c));
      g.fillStyle = wood; g.fillRect(-0.3, 0.05, 0.6, 6);
      g.fillStyle = "#d3cbc2"; g.beginPath(); g.ellipse(0, 0.07, 1.25, 0.2, 0, 0, 7); g.fill();
      g.fillStyle = "#fbf9f6"; g.beginPath(); g.ellipse(0, 0, 1.25, 0.19, 0, 0, 7); g.fill();
      const cup = pic(S.tower.length ? S.tower[0].f.cup : CHOICE[0].cup);
      if (ready(cup)) g.drawImage(cup, -CUP / 2 - 0.0, 0.05 - (CUP * 734) / 560, CUP, (CUP * 734) / 560);
    }

    const melt = S.state === "ready" ? 0 : 1 - Math.max(0, S.time) / TIME;
    S.tower.forEach((s, k) => {
      if (!k) return; // the first swirl is part of the cup
      const y = bottomOf(k), x = s.x + sway(k);
      if (y + 1 < low || y > high) return;
      const since = S.clock - S.hit, wave = calm || !live ? 0 : Math.exp(-since * 5) * Math.sin(since * 22 - (S.tower.length - 1 - k) * 0.9) * 0.1 * Math.max(0, 1 - (S.tower.length - 1 - k) * 0.16);
      g.fillStyle = "rgba(36,30,28,.16)"; g.beginPath(); g.ellipse(x, -y + 0.02, 0.36, 0.05, 0, 0, 7); g.fill();
      swirl(g, s.f, x, y - 0.02, s.turn + sway(k) * 0.12, 1 + wave, 1 - wave);
      g.save(); g.translate(x, -y); drip(g, s.f, k, melt * Math.min(1, (S.tower.length - k) / 5)); g.restore();
    });
    if (live) {
      S.lost.forEach((s) => swirl(g, s.f, s.x, s.y, s.turn));
      if (S.fall) swirl(g, S.fall.f, S.fall.x, S.fall.y, 0, 0.97, 1.04);
      if (S.hang && !S.fall) { // held by the arc and dot of the logo
        const at = hangAt(), lean = Math.cos(S.swing) * 0.1, dark = at.y > 11;
        swirl(g, S.hang, at.x, at.y, lean);
        g.save(); g.translate(at.x, -at.y - 0.4); g.rotate(lean); g.strokeStyle = g.fillStyle = dark ? "#E6D8CB" : "#405B67"; g.lineCap = "round"; g.lineWidth = 0.035;
        g.beginPath(); g.arc(0, 0, 0.62, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.beginPath(); g.arc(0, -0.74, 0.055, 0, 7); g.fill(); g.restore();
      }
      S.bits.forEach((b) => { g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, -b.y, b.r, 0, 7); g.fill(); }); g.globalAlpha = 1;
    }
    g.restore();
  }

  /* ---------- playing ---------- */
  let W = 0, H = 0, unit = 100, idle = 0, wake = null;
  const GROUND = 0.86;
  const { g } = ui.canvas((w, h) => { W = w; H = h; unit = Math.min(w * 0.4, h * 0.205); if (wake) wake(); });

  // where the camera wants to be: over the top of the tower while playing, far enough back for the whole tower afterwards
  function aim() {
    const top = bottomOf(S.tower.length - 1) + SH;
    if (S.state !== "play") { // the table just above the card
      const line = ui.cardTop() - 14, z = Math.min(1, (line - 24) / ((top + 0.35) * unit));
      return { x: 0, y: -0.3 - (H * GROUND - line) / (unit * z), z };
    }
    return { x: topX() * 0.8, y: Math.max(0, bottomOf(S.tower.length) - (GROUND - 0.6) * H / unit), z: 1 };
  }
  function frame(dt) {
    S.clock += dt; S.wobble *= Math.exp(-dt * 1.4);
    if (S.state === "play") {
      S.swing += dt * Math.min(4.6, 2.5 + S.tower.length * 0.06);
      if (S.tower.length > 1 || S.lives < LIVES) { S.time -= dt; S.played += dt; } // the clock starts with the first drop
      if (S.fall) {
        S.fall.v += dt * 17; S.fall.y -= S.fall.v * dt;
        if (S.fall.y <= bottomOf(S.tower.length)) land();
      }
      if (S.time <= 0 && !S.fall) finish();
    } else if (S.state === "ready") S.swing += dt * 1.6;
    S.lost.forEach((s) => { s.v += dt * 17; s.y -= s.v * dt; s.x += s.vx * dt; s.turn += s.spin * dt; });
    S.lost = S.lost.filter((s) => s.y > S.cam.y - 6);
    S.bits.forEach((b) => { b.vy -= dt * 6; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; });
    S.bits = S.bits.filter((b) => b.life > 0);
    const to = aim(), k = 1 - Math.exp(-dt * (S.state === "over" ? 2.6 : 5));
    ["x", "y", "z"].forEach((a) => { S.cam[a] += (to[a] - S.cam[a]) * k; });
    draw(g, W, H, unit, S.cam, GROUND, true);
    if (S.state === "play") {
      ui.time(S.time, TIME);
      ui.ink(S.cam.y + 1.5 > 11.4 ? "#F7F0DE" : "#24333B");
    }
    idle += dt;
    return S.state === "play" || idle < (S.state === "over" ? 5 : 60); // rests when nothing happens
  }

  function start() {
    const first = CHOICE[Math.floor(Math.random() * CHOICE.length)];
    pic(first.cup); ["s-cookie-seasalt", "s-bonbon-caramel", "g-fior-di-latte"].forEach(pic);
    Object.assign(S, { state: "play", tower: [{ f: first, x: 0, turn: 0 }], fall: null, lost: [], bits: [], time: TIME, played: 0, lives: LIVES, perfect: 0, run: 0, swing: -1.2, wobble: 0, place: 0 });
    S.hang = nextFlavour(first);
    ui.hud({ label: "scoops", lives: LIVES, time: TIME });
    ui.say(t("Tap to drop"), 1800);
    idle = 0;
    wake();
  }
  function showCount() { ui.score(S.tower.length - 1); ui.lives(S.lives); }
  function drop() {
    if (S.state !== "play" || S.fall || !S.hang) return;
    const at = hangAt();
    S.fall = { f: S.hang, x: at.x, y: at.y, v: 0 };
  }
  function land() {
    const { f, x } = S.fall, k = S.tower.length, under = topX() + sway(k - 1), off = x - under;
    S.fall = null;
    if (Math.abs(off) > HOLDS) { // slides off
      S.lost.push({ f, x, y: bottomOf(k), v: -1.5, vx: Math.sign(off) * 1.6, spin: Math.sign(off) * 5, turn: 0 });
      S.lives--; S.run = 0; S.wobble = 1; buzz(60);
      ui.say(S.lives > 0 ? t("Oh no!") : t("That was the last one"));
      showCount();
      if (S.lives <= 0) { finish(); return; }
    } else {
      const exact = Math.abs(off) < PERFECT;
      S.tower.push({ f, x: topX() + (exact ? 0 : off), turn: exact ? 0 : off * 0.16 });
      S.hit = S.clock; S.wobble = Math.min(1, S.wobble + Math.abs(off) * 0.9);
      if (exact) {
        S.perfect++; S.run++; buzz(18);
        for (let i = 0; i < 22; i++) { const a = rnd(S.clock * 9 + i) * 6.3; S.bits.push({ x: x + Math.cos(a) * 0.4, y: bottomOf(k) + 0.1, vx: Math.cos(a) * 1.6, vy: 1 + Math.abs(Math.sin(a)) * 2.2, r: 0.012 + rnd(i) * 0.02, c: ["#D9B66B", "#F7F0DE", "#90ADCB", f.colour][i % 4], life: 0.9 }); }
        if (S.run % 3 === 0) { S.time = Math.min(S.time + 3, TIME, MOST_TIME - S.played); ui.say(t("Frozen! +3 seconds")); }
        else ui.say(t("Perfect"), 800);
      } else { S.run = 0; buzz(8); }
      const n = S.tower.length - 1;
      if (S.place < PLACES.length && n >= PLACES[S.place][0]) ui.say(t(PLACES[S.place++][1]), 1700);
      if (n === 18) SKY.forEach(([name]) => pic(name));
      ui.tell(f.name); showCount();
    }
    S.hang = nextFlavour(f);
    S.swing = (S.tower.length % 2 ? 1 : -1) * 1.35; // from the edge again, taking turns
  }

  function finish() {
    const n = S.tower.length - 1;
    S.state = "over"; S.hang = null; idle = 0;
    // the flavour of the tower that can be ordered today
    const f = S.tower.slice().reverse().map((s) => s.f).find((x) => x.on && x.price);
    ui.over({ score: n, rank: RANKS.filter(([need]) => n >= need).pop()[1], dish: f && { id: f.id, name: f.name, price: f.price, pic: f.cup } });
    wake();
  }

  ui.pad("Drop the scoop", drop);
  S.tower = [{ f: CHOICE[0], x: 0, turn: 0 }]; S.hang = CHOICE[1] || CHOICE[0]; S.swing = 0.4;
  S.cam = null;
  wake = ui.loop((dt) => { if (!S.cam) S.cam = aim(); return frame(dt); });
  return {
    start, ended() { idle = 0; wake(); }, test: { state: S, drop, hangAt },
    poster(p) { const top = bottomOf(S.tower.length - 1) + SH; draw(p, 1080, 1920, 400, { x: 0, y: 0, z: Math.min(1, 1120 / (400 * (top + 0.1))) }, 0.87, false); },
  };
  },
});
