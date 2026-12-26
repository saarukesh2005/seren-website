/* Slice It: draw one cut through the dessert so that both halves are equal. Eight desserts, stranger each time. */
window.SEREN_GAMES.add({
  id: "slice", name: "Slice It", line: "One cut, two equal halves", icon: "toast-classic", unit: "points",
  how: "Two people, one dessert. Swipe one straight cut so that both halves are the same size. Eight desserts, and they get harder to judge.",
  make(ui) {
    const ROUNDS = 8, ORDER = ["cookie-seasalt", "toast-classic", "ent-hazelnut", "fruit-mango", "croissant-butter", "fruit-pear", "croissant-suisse", "choux-matcha"];
    let W = 0, H = 0, wake = null; const { g } = ui.canvas((w, h) => { W = w; H = h; if (wake) wake(); });
    const S = { n: 0, points: 0, from: null, to: null, cut: null, since: 0, stage: "idle", turn: 0, came: 0, shape: null };
    const place = () => { const low = ui.state === "ready" ? ui.cardTop() : H - 20, size = Math.max(60, Math.min(W * 0.8, (low - 90) * 0.86, 420)); return { x: W / 2, y: 80 + (low - 80) / 2, size }; };
    // the dessert, turned, on a 240-pixel square: its picture and where it is solid
    function shape(name, turn) {
      const c = document.createElement("canvas"); c.width = c.height = 480; const q = c.getContext("2d", { willReadFrequently: true }); ui.put(q, `t-${name}`, 240, 240, 400, turn);
      const d = q.getImageData(0, 0, 480, 480).data, dots = []; for (let y = 0; y < 480; y += 3) for (let x = 0; x < 480; x += 3) if (d[(y * 480 + x) * 4 + 3] > 120) dots.push([x / 480 - 0.5, y / 480 - 0.5]);
      return { c, dots };
    }
    async function next() { const name = ORDER[S.n % ORDER.length]; await ui.load([`t-${name}`]); if (!ui.alive()) return; S.shape = shape(name, S.n < 2 ? 0 : Math.random() * 6.28); S.cut = S.from = S.to = null; S.stage = "ready"; S.came = 0; wake(); }
    function judge(a, b) { // a, b: two points of the line, in the dessert's own measure
      const nx = -(b[1] - a[1]), ny = b[0] - a[0], len = Math.hypot(nx, ny), left = S.shape.dots.filter(([x, y]) => (x - a[0]) * nx + (y - a[1]) * ny > 0).length, share = left / S.shape.dots.length;
      if (share < 0.02 || share > 0.98) { ui.say(ui.t("Cut through the dessert"), 900); S.from = S.to = null; return; }
      const small = Math.min(share, 1 - share), p = Math.max(0, Math.round(100 - (0.5 - small) * 420)); S.points += p; ui.score(S.points); S.cut = { a, n: [nx / len, ny / len], share, line: [a, b] }; S.stage = "cut"; S.since = 0; ui.buzz(15);
      ui.say(`${Math.round(share * 100)} : ${100 - Math.round(share * 100)}`, 1500); ui.tell(p >= 96 ? ui.t("Perfect") : p >= 75 ? ui.t("Fair enough") : ui.t("Someone got less"));
    }
    const own = (x, y) => { const p = place(); return [(x - p.x) / p.size, (y - p.y) / p.size]; };
    ui.pad("Swipe to cut", (x, y) => { if (S.stage === "ready" && x !== undefined) { S.from = S.to = own(x, y); wake(); } }, (x, y, down) => { if (S.from && down && S.stage === "ready") { S.to = own(x, y); wake(); } }, () => { if (S.stage === "ready" && S.from && S.to && Math.hypot(S.to[0] - S.from[0], S.to[1] - S.from[1]) > 0.12) judge(S.from, S.to); else S.from = S.to = null; });
    function draw() {
      const p = place(), c = g.createLinearGradient(0, 0, 0, H); c.addColorStop(0, "#f5ecdd"); c.addColorStop(1, "#cbd9e6"); g.fillStyle = c; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(36,51,59,.12)"; g.beginPath(); g.arc(p.x, p.y + 12, p.size * 0.56, 0, 7); g.fill(); g.fillStyle = "#fdfbf7"; g.beginPath(); g.arc(p.x, p.y, p.size * 0.56, 0, 7); g.fill(); g.strokeStyle = "#D9B66B"; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.size * 0.52, 0, 7); g.stroke();
      if (!S.shape) return;
      const half = (side) => { // one side of the cut, moved away from the other
        const { a, n } = S.cut, away = Math.min(1, S.since * 3), k = (1 - (1 - away) ** 3) * 0.055 * side, t = [-n[1], n[0]]; g.save(); g.translate(p.x + n[0] * k * p.size, p.y + n[1] * k * p.size); g.scale(p.size, p.size); g.beginPath();
        [[-3, 0], [3, 0], [3, 3 * side], [-3, 3 * side]].forEach(([u, v], i) => g[i ? "lineTo" : "moveTo"](a[0] + t[0] * u + n[0] * v, a[1] + t[1] * u + n[1] * v)); g.closePath(); g.clip(); g.drawImage(S.shape.c, -0.5, -0.5, 1, 1); g.restore();
      };
      if (S.cut) { half(1); half(-1); } else { const k = ui.calm ? 1 : Math.min(1, 0.7 + S.came * 1.6); g.save(); g.translate(p.x, p.y); g.scale(k, k); g.drawImage(S.shape.c, -p.size / 2, -p.size / 2, p.size, p.size); g.restore(); }
      if (S.from && S.to && !S.cut) { const [a, b] = [S.from, S.to].map(([x, y]) => [p.x + x * p.size, p.y + y * p.size]); g.strokeStyle = "#405B67"; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); [a, b].forEach((q) => { g.fillStyle = "#D9B66B"; g.beginPath(); g.arc(...q, 6, 0, 7); g.fill(); }); }
    }
    wake = ui.loop((dt) => {
      S.came += dt;
      if (S.stage === "cut") { S.since += dt; if (S.since > 1.5) { S.n++; if (S.n >= ROUNDS) { S.stage = "done"; ui.over({ score: S.points, rank: S.points >= 740 ? "Cuts like a pâtissier" : S.points >= 520 ? "Fair and square" : "Keeps the bigger half", wait: 100 }); } else { S.stage = "wait"; next(); } } }
      draw(); return S.stage === "cut" || S.came < 1 || S.stage === "ready" && !!S.from;
    });
    ui.load([`t-${ORDER[0]}`]).then(() => { if (ui.alive()) { S.shape = shape(ORDER[0], 0); S.came = 0; wake(); } });
    return {
      start() { ui.hud({ label: "points" }); S.n = S.points = 0; S.stage = "wait"; ui.say(ui.t("Swipe to cut"), 1500); next(); }, ended() { S.came = 0; wake(); },
      test: { get can() { return S.stage === "ready"; }, auto(off) { const d = S.shape.dots, x = d.map((q) => q[0]).sort((a, b) => a - b)[d.length >> 1] + off; judge([x, -0.6], [x, 0.6]); wake(); } },
      poster(p, arch) { arch(p); if (S.shape) p.drawImage(S.shape.c, 540 - 340, 1200 - 340, 680, 680); },
    };
  },
});
