/* Perfect Pour: hold to pour, let go when the drink reaches the gold line. Eight glasses, each quicker or trickier. */
window.SEREN_GAMES.add({
  id: "pour", name: "Perfect Pour", line: "Stop exactly at the gold line", icon: "t-chocolat-chaud", unit: "points",
  how: "Hold to pour, let go at the gold line. The last drops keep falling, so let go a little early. Eight glasses, up to 100 points each.",
  make(ui) {
    const { rnd, clamp } = ui, GLASSES = 8;
    const DRINKS = [["Mango", "#f2a62d", "#ffd36b"], ["Chocolate", "#4b2a1e", "#8d5a3d"], ["Strawberry", "#e8667c", "#f8b9c3"], ["Matcha", "#8fae5a", "#cfe0a5"], ["Blueberry", "#4d5f9e", "#9fb0dc"], ["Caramel", "#c4843c", "#eec48a"]];
    const SHAPES = [[1, 1], [0.72, 1], [1, 0.62], [0.55, 1], [1.05, 0.8], [0.62, 0.95]]; // width at the top and at the bottom: narrow parts fill faster
    let W = 0, H = 0, wake = null;
    const { g } = ui.canvas((w, h) => { W = w; H = h; if (wake) wake(); });
    const S = { n: 0, points: 0, level: 0, goal: 0.7, speed: 0.4, hold: false, stage: "idle", tail: 0, since: 0, drink: DRINKS[0], shape: SHAPES[0], slide: 0, clock: 0, last: 0 };
    function next() { S.drink = DRINKS[S.n % DRINKS.length]; S.shape = SHAPES[S.n % SHAPES.length]; S.goal = 0.5 + Math.random() * 0.36; S.level = 0; S.speed = 0.36 + S.n * 0.055; S.stage = "ready"; S.hold = false; S.tail = 0; S.slide = 1; }
    const down = () => { if (ui.state === "play" && S.stage === "ready") { S.hold = true; S.stage = "pour"; } };
    const up = () => { if (S.stage === "pour" && S.hold) { S.hold = false; S.stage = "drip"; S.tail = 0.05 + S.speed * 0.07; } };
    ui.pad("Hold to pour", down, null, up);
    const wide = (k) => { const [a, b] = S.shape; return b + (a - b) * k; };
    function judge() {
      const off = Math.abs(S.level - S.goal), over = S.level >= 1, p = over ? 0 : Math.max(0, Math.round(100 - off * 520)); S.last = p; S.points += p; ui.score(S.points); S.stage = "judged"; S.since = 0;
      ui.say(over ? ui.t("Spilled!") : p >= 95 ? ui.t("Perfect") : p >= 70 ? ui.t("So close") : S.level < S.goal ? ui.t("Too little") : ui.t("Too much")); ui.buzz(p >= 95 ? 25 : 8);
    }
    function draw() {
      const idle = ui.state === "ready", top = 84, low = idle ? ui.cardTop() - 20 : Math.min(H - 40, H * 0.9);
      const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, "#f7f0de"); wall.addColorStop(1, "#dce5ee"); g.fillStyle = wall; g.fillRect(0, 0, W, H);
      const tall = Math.min((low - top) * 0.66, 380), broad = Math.min(W * 0.52, tall * 0.62), x = W / 2 + S.slide * S.slide * W, y1 = low - 22, y0 = y1 - tall;
      g.fillStyle = "#fbf9f6"; g.beginPath(); g.ellipse(W / 2, y1 + 14, Math.min(W * 0.44, 260), 22, 0, 0, 7); g.fill(); g.fillStyle = "#d9c7b2"; g.fillRect(0, y1 + 30, W, H); g.fillStyle = "#fbf9f6"; g.beginPath(); g.ellipse(W / 2, y1 + 14, Math.min(W * 0.44, 260), 20, 0, 0, 7); g.fill();
      const inside = (k0, k1) => { g.beginPath(); g.moveTo(x - (wide(k0) * broad) / 2, y1 - k0 * tall); g.lineTo(x - (wide(k1) * broad) / 2, y1 - k1 * tall); g.lineTo(x + (wide(k1) * broad) / 2, y1 - k1 * tall); g.lineTo(x + (wide(k0) * broad) / 2, y1 - k0 * tall); g.closePath(); };
      inside(0, 1); g.fillStyle = "rgba(255,255,255,.55)"; g.fill();
      if (S.level > 0) {
        const k = Math.min(1, S.level), y = y1 - k * tall, w = (wide(k) * broad) / 2; inside(0, k);
        const c = g.createLinearGradient(x - broad / 2, 0, x + broad / 2, 0); c.addColorStop(0, S.drink[1]); c.addColorStop(0.35, S.drink[2]); c.addColorStop(1, S.drink[1]); g.fillStyle = c; g.fill();
        g.fillStyle = S.drink[2]; g.beginPath(); g.ellipse(x, y, w, 7 + (S.stage === "pour" && !ui.calm ? Math.sin(S.clock * 20) * 1.5 : 0), 0, 0, 7); g.fill();
      }
      if (S.stage === "pour" || (S.stage === "drip" && S.tail > 0.02)) { // the stream, under the jug
        const end = y1 - Math.min(1, S.level) * tall, t = S.hold ? 9 : 4; g.strokeStyle = S.drink[1]; g.lineWidth = t; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y0 - 30); for (let i = 1; i <= 6; i++) g.lineTo(x + (ui.calm ? 0 : Math.sin(S.clock * 16 + i) * 1.4), y0 - 30 + ((end - y0 + 30) * i) / 6); g.stroke();
      }
      inside(0, 1); g.strokeStyle = "#405B67"; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 6; g.beginPath(); g.moveTo(x - wide(0.15) * broad * 0.38, y1 - tall * 0.12); g.lineTo(x - wide(0.85) * broad * 0.38, y1 - tall * 0.85); g.stroke();
      const gy = y1 - S.goal * tall, gw = (wide(S.goal) * broad) / 2 + 22; g.strokeStyle = "#C79A3F"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - gw, gy); g.lineTo(x + gw, gy); g.stroke(); g.fillStyle = "#C79A3F"; [-1, 1].forEach((s) => { g.beginPath(); g.arc(x + s * gw, gy, 5, 0, 7); g.fill(); });
      // the jug: tips while it pours
      g.save(); g.translate(x + 12, y0 - 42); g.rotate(S.hold ? -0.5 : 0); g.fillStyle = "#90ADCB"; g.strokeStyle = "#405B67"; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); g.arc(60, 6, 17, -1.4, 1.5); g.stroke(); g.beginPath(); g.moveTo(-12, -22); g.quadraticCurveTo(8, -26, 56, -22); g.quadraticCurveTo(52, -4, 62, 14); g.quadraticCurveTo(68, 34, 48, 38); g.lineTo(14, 38); g.quadraticCurveTo(-4, 32, 2, 12); g.quadraticCurveTo(8, -6, -12, -22); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#F7F0DE"; g.fillRect(4, 14, 58, 5); g.restore();
      if (S.level >= 1) { g.fillStyle = S.drink[1]; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(x + s * (wide(1) * broad * 0.5 + rnd(i) * 10), y0 + ((S.since * 260 + rnd(i) * tall) % tall), 4, 9, 0, 0, 7); g.fill(); } }
    }
    wake = ui.loop((dt) => {
      S.clock += dt; S.slide = Math.max(0, S.slide - dt * 3.4);
      if (S.hold) S.level += (S.speed * dt) / (0.35 + 0.65 * wide(S.level));
      if (S.stage === "drip") { const d = Math.min(S.tail, dt * 0.16); S.tail -= d; S.level += d; if (S.tail <= 0) judge(); }
      if (S.level >= 1 && (S.stage === "pour" || S.stage === "drip")) { S.hold = false; S.level = 1; judge(); }
      if (S.stage === "judged") { S.since += dt; if (S.since > 1.15) { S.n++; if (S.n >= GLASSES) { S.stage = "done"; ui.over({ score: S.points, rank: S.points >= 700 ? "Steady as a pastry chef" : S.points >= 450 ? "Good hands" : "Thirsty work", wait: 100 }); } else { next(); ui.tell(`${S.n + 1} / ${GLASSES}`); } } }
      if (ui.state === "ready") { S.level = clamp(0.35 + Math.sin(S.clock) * 0.2, 0, 1); }
      draw(); return ui.state !== "over" || S.clock < 1e9 && S.slide > 0;
    });
    return { start() { ui.hud({ label: "points" }); Object.assign(S, { n: 0, points: 0 }); next(); ui.say(ui.t("Hold to pour"), 1700); wake(); }, ended() { wake(); }, test: { S, down, up }, poster(p, arch) { arch(p); ui.put(p, "t-chocolat-chaud", 540, 1240, 620); } };
  },
});
