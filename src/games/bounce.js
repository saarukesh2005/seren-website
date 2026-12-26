/* Bomboloni Bounce: keep the doughnut in the air with the tray and clear the shelf of chocolates. */
window.SEREN_GAMES.add({
  id: "bounce", name: "Bomboloni Bounce", line: "Keep it off the floor", icon: "bomb-vanilla", unit: "chocolates",
  how: "Slide your finger to move the tray. Bounce the bombolone into the chocolates and clear the shelf. You have three.",
  make(ui) {
    let W = 0, H = 0, wake = null; const { g } = ui.canvas((w, h) => { W = w; H = h; if (wake) wake(); });
    // the field is 1 wide and `tall` high, whatever the screen
    const COLS = 7, R = 0.042, S = { ball: { x: 0.5, y: 1, vx: 0, vy: 0, turn: 0 }, tray: 0.5, want: 0.5, wide: 0.26, bricks: [], held: true, lives: 3, hit: 0, level: 0, playing: false, bits: [], idle: 0 };
    const KINDS = ["t-bonbon-caramel", "t-bonbon-coconut", "t-bonbon-coffee", "t-bonbon-hazelnut", "t-bonbon-almond", "t-truffle-classic"];
    const field = () => { const top = 74, u = Math.max(60, Math.min(W - 16, 560, (H - top) / 1.12)); return { u, x: (W - u) / 2, y: top, tall: (H - top - 12) / u }; };
    const trayY = () => field().tall - 0.12;
    function shelf() { S.bricks = []; const rows = Math.min(6, 3 + S.level); for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) { if (S.level % 3 === 1 && (r + c) % 4 === 3) continue; if (S.level % 3 === 2 && Math.abs(c - 3) > r + 1) continue; S.bricks.push({ x: (c + 0.5) / COLS, y: 0.09 + r * 0.115, k: KINDS[(r + S.level) % KINDS.length], n: r === 0 && S.level ? 2 : 1 }); } }
    function hold() { S.held = true; S.ball.vx = S.ball.vy = 0; }
    function go() { if (!S.playing || !S.held) return; S.held = false; const v = 0.92 + S.level * 0.09; S.ball.vx = v * (Math.random() < 0.5 ? -0.42 : 0.42); S.ball.vy = -v * 0.9; }
    const steer = (x) => { if (x !== undefined) { const f = field(); S.want = (x - f.x) / f.u; } };
    ui.pad("Move the tray", (x) => { steer(x); }, (x, y, down) => steer(x), () => go());
    ui.on(document, "keydown", (e) => { if (e.key === "ArrowLeft") S.want = S.tray - 0.16; if (e.key === "ArrowRight") S.want = S.tray + 0.16; });
    function step(dt) {
      const b = S.ball, y0 = trayY();
      b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.vx * dt * 9;
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } if (b.x > 1 - R) { b.x = 1 - R; b.vx = -Math.abs(b.vx); } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y > y0 - R && b.y < y0 + 0.03 && Math.abs(b.x - S.tray) < S.wide / 2 + R * 0.7) { // where it lands on the tray decides the angle
        const v = Math.min(1.75, Math.hypot(b.vx, b.vy) * 1.012), a = ui.clamp((b.x - S.tray) / (S.wide / 2), -1, 1) * 1.02; b.vx = v * Math.sin(a); b.vy = -v * Math.cos(a); b.y = y0 - R; ui.buzz(6);
      }
      const near = S.bricks.find((q) => Math.hypot(q.x - b.x, q.y - b.y) < R + 0.052);
      if (near) {
        const dx = b.x - near.x, dy = b.y - near.y, d = Math.hypot(dx, dy) || 1, dot = (b.vx * dx + b.vy * dy) / d; if (dot < 0) { b.vx -= (2 * dot * dx) / d; b.vy -= (2 * dot * dy) / d; }
        if (Math.abs(b.vy) < 0.22) b.vy = b.vy < 0 ? -0.22 : 0.22; // never stuck going sideways
        if (--near.n <= 0) { S.bricks.splice(S.bricks.indexOf(near), 1); S.hit++; ui.score(S.hit); for (let i = 0; i < 9; i++) S.bits.push({ x: near.x, y: near.y, vx: (Math.random() - 0.5) * 0.9, vy: (Math.random() - 0.7) * 0.9, r: 0.005 + Math.random() * 0.008, c: ui.any(["#6b3a22", "#D9B66B", "#F7F0DE"]), life: 0.7 }); }
      }
      if (b.y > field().tall + 0.1) { S.lives--; ui.lives(S.lives); ui.buzz(50); hold(); if (S.lives <= 0) { S.playing = false; S.idle = 0; ui.over({ score: S.hit, rank: S.hit >= 70 ? "Tray acrobat" : S.hit >= 28 ? "Good catch" : "Sugar on the floor" }); } else ui.say(ui.t("Tap to serve again")); }
    }
    function draw() {
      const f = field(), c = g.createLinearGradient(0, 0, 0, H); c.addColorStop(0, "#c9d8e6"); c.addColorStop(1, "#f5ecdd"); g.fillStyle = c; g.fillRect(0, 0, W, H);
      if (W > f.u + 40) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(f.x, 0, f.u, H); }
      const X = (x) => f.x + x * f.u, lift = ui.state === "ready" ? Math.max(0, f.y + trayY() * f.u - ui.cardTop() + 60) : 0, Y = (y) => f.y + y * f.u;
      S.bricks.forEach((q) => { g.fillStyle = "rgba(36,51,59,.16)"; g.beginPath(); g.ellipse(X(q.x), Y(q.y + 0.045), f.u * 0.045, f.u * 0.012, 0, 0, 7); g.fill(); ui.put(g, q.k, X(q.x), Y(q.y), f.u * 0.108); if (q.n > 1) { g.strokeStyle = "#D9B66B"; g.lineWidth = 2.5; g.beginPath(); g.arc(X(q.x), Y(q.y), f.u * 0.062, 0, 7); g.stroke(); } });
      const ty = Y(trayY()) - lift, tw = S.wide * f.u; g.fillStyle = "#405B67"; g.beginPath(); g.ellipse(X(S.tray), ty + f.u * 0.02, tw / 2, f.u * 0.026, 0, 0, 7); g.fill(); g.fillStyle = "#E9EEF2"; g.beginPath(); g.ellipse(X(S.tray), ty + f.u * 0.012, tw / 2, f.u * 0.022, 0, 0, 7); g.fill(); g.strokeStyle = "#D9B66B"; g.lineWidth = 2; g.stroke();
      if (S.lives > 0) ui.put(g, "t-bomb-vanilla", X(S.ball.x), Y(S.ball.y) - lift, R * 2.5 * f.u, S.ball.turn);
      S.bits.forEach((p) => { g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.beginPath(); g.arc(X(p.x), Y(p.y), p.r * f.u, 0, 7); g.fill(); }); g.globalAlpha = 1;
    }
    wake = ui.loop((dt) => {
      S.want = ui.clamp(S.want, S.wide / 2, 1 - S.wide / 2); S.tray += (S.want - S.tray) * (1 - Math.exp(-dt * 26));
      if (S.held) { S.ball.x = S.tray; S.ball.y = trayY() - R; }
      else if (S.playing) { const n = 4; for (let i = 0; i < n && !S.held && S.playing; i++) step(dt / n); if (!S.bricks.length) { S.level++; shelf(); hold(); ui.say(ui.t("Shelf cleared!")); } }
      S.bits.forEach((p) => { p.vy += 1.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); S.bits = S.bits.filter((p) => p.life > 0);
      draw(); S.idle += dt; return S.playing || S.idle < 3;
    });
    shelf(); ui.load([...KINDS, "t-bomb-vanilla"]).then(() => { if (ui.alive()) { S.idle = 0; wake(); } });
    return { start() { ui.hud({ label: "chocolates", lives: 3 }); Object.assign(S, { lives: 3, hit: 0, level: 0, playing: true, bits: [], idle: 0, tray: 0.5, want: 0.5 }); shelf(); hold(); ui.say(ui.t("Tap to serve"), 1600); wake(); }, test: { S, go } };
  },
});
