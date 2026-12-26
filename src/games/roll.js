/* Cookie Roll: a cookie rolls along the counter. Tap to jump, tap again in the air for a second jump. */
window.SEREN_GAMES.add({
  id: "roll", name: "Cookie Roll", line: "Jump the cups, catch the bonbons", icon: "cookie-seasalt", unit: "metres",
  how: "The cookie rolls by itself. Tap to jump, and tap again in the air to jump higher. Catch bonbons for extra metres.",
  make(ui) {
    const { put, rnd, calm } = ui;
    let W = 0, H = 0, u = 40, wake = null;
    const { g } = ui.canvas((w, h) => { W = w; H = h; u = Math.min(w / 9, h / 11); if (wake) wake(); });
    // lengths in cookies' half-widths ("u"); x grows to the right, y is the height above the counter
    const R = 0.62, S = { at: 0, y: 0, v: 0, jumps: 0, turn: 0, speed: 5, things: [], sweets: [], next: 9, bonus: 0, over: false, playing: false, idle: 0, pop: [] };
    const KINDS = [["gelato-vanilla-bean", 1.5, 0.95], ["gelato-strawberry", 1.5, 0.95], ["t-toast-classic", 1.45, 1.05], ["t-croissant-butter", 1.4, 0.75], ["t-choux-matcha", 1.4, 1.2]]; // picture, size, height that touches
    const floor = () => (S.playing || S.over ? H * 0.74 : Math.min(H * 0.74, ui.cardTop() - u * 0.9));
    const metres = () => Math.floor(S.at / 2) + S.bonus;
    function jump() { if (!S.playing || S.jumps > 1) return; S.v = S.jumps ? 10.5 : 12.2; S.jumps++; S.idle = 0; }
    function more() {
      const two = S.at > 60 && Math.random() < 0.28, kind = ui.any(KINDS);
      S.things.push({ x: S.next, k: kind }); if (two) S.things.push({ x: S.next + 1.25, k: ui.any(KINDS) });
      if (Math.random() < 0.6) { const high = Math.random() < 0.5; for (let i = 0; i < 3; i++) S.sweets.push({ x: S.next + (high ? -1 + i : 3 + i * 0.9), y: high ? 3.1 + (i === 1 ? 0.35 : 0) : 0.7, k: ui.any(["t-bonbon-caramel", "t-bonbon-coffee", "t-bonbon-coconut"]) }); }
      S.next += (two ? 8.2 : 6.6) + Math.random() * 4 + S.speed * 0.25;
    }
    function draw() {
      const base = floor(), wide = W / u, x0 = Math.min(2.3, wide * 0.26), sx = (x) => (x - S.at + x0) * u;
      const wall = g.createLinearGradient(0, 0, 0, base); wall.addColorStop(0, "#dfe6ec"); wall.addColorStop(1, "#f7f0de"); g.fillStyle = wall; g.fillRect(0, 0, W, H);
      const far = (S.at * 0.3) % 6.4; // arches of the shop pass slowly behind
      for (let i = -1; i < wide / 6.4 + 1; i++) {
        const x = (i * 6.4 - far + 3) * u, r = 1.7 * u;
        [0, 0.17, 0.34].forEach((d) => { const q = r + d * u; g.beginPath(); g.moveTo(x - q, base); g.lineTo(x - q, base - 4 * u); g.arc(x, base - 4 * u, q, Math.PI, 0); g.lineTo(x + q, base); if (!d) { g.fillStyle = "#fdfaf3"; g.fill(); } g.lineWidth = u * 0.06; g.strokeStyle = "#ecd9ac"; g.stroke(); });
      }
      g.fillStyle = "#d9c7b2"; g.fillRect(0, base, W, u * 0.22); g.fillStyle = "#90ADCB"; g.fillRect(0, base + u * 0.22, W, H);
      g.fillStyle = "rgba(255,255,255,.16)"; const step = 1.2, off = S.at % step; for (let i = -1; i < wide / step + 1; i++) g.fillRect((i * step - off) * u, base + u * 0.22, u * 0.6, H);
      S.things.forEach((o) => { const x = sx(o.x), size = o.k[1] * u, im = ui.pic(o.k[0]); if (x < -size || x > W + size || !ui.ready(im)) return; const k = size / Math.max(im.naturalWidth, im.naturalHeight); g.drawImage(im, x - (im.naturalWidth * k) / 2, base - im.naturalHeight * k * (o.k[0].startsWith("t-") ? 0.9 : 0.98) + u * 0.04, im.naturalWidth * k, im.naturalHeight * k); });
      S.sweets.forEach((o) => { const x = sx(o.x); if (x > -u && x < W + u) put(g, o.k, x, base - o.y * u - (calm ? 0 : Math.sin(S.at + o.x) * 0.08 * u), 0.72 * u); });
      g.fillStyle = `rgba(36,51,59,${0.24 - Math.min(0.17, S.y * 0.05)})`; g.beginPath(); g.ellipse(x0 * u, base + u * 0.06, R * u * (1 - Math.min(0.5, S.y * 0.12)), u * 0.1, 0, 0, 7); g.fill();
      put(g, "t-cookie-seasalt", x0 * u, base - (S.y + R) * u, R * 2.15 * u, S.turn);
      S.pop.forEach((p) => { g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x * u, base - p.y * u, p.r * u, 0, 7); g.fill(); }); g.globalAlpha = 1;
      return x0;
    }
    const burst = (x, y, c, n) => { for (let i = 0; i < n; i++) S.pop.push({ x, y, vx: (rnd(i + S.at) - 0.5) * 7, vy: rnd(i * 3 + S.at) * 6, r: 0.04 + rnd(i) * 0.08, c: c[i % c.length], life: 1 }); };
    wake = ui.loop((dt) => {
      const x0 = Math.min(2.3, (W / u) * 0.26);
      if (S.playing) {
        S.speed = Math.min(11.5, 5.4 + S.at * 0.014); S.at += S.speed * dt; S.turn += (S.speed * dt) / R;
        S.v -= 32 * dt; S.y += S.v * dt; if (S.y <= 0) { S.y = 0; S.v = 0; S.jumps = 0; }
        while (S.next < S.at + W / u + 2) more();
        S.sweets = S.sweets.filter((o) => { const near = Math.hypot(o.x - S.at, o.y - (S.y + R)) < 0.9; if (near) { S.bonus += 5; ui.buzz(8); burst(x0, o.y, ["#D9B66B", "#fff"], 8); } return !near && o.x > S.at - 6; });
        S.things = S.things.filter((o) => o.x > S.at - 6);
        ui.score(metres());
        if (S.things.some((o) => Math.abs(o.x - S.at) < 0.42 + R * 0.55 && S.y < o.k[2] - 0.12)) {
          S.playing = false; S.over = true; S.idle = 0; ui.buzz(80); burst(x0, S.y + R, ["#b5793f", "#4a2a1a", "#e2b277"], 26); S.v = 7;
          const m = metres(); ui.over({ score: m, rank: m >= 250 ? "Rolling legend" : m >= 100 ? "On a roll" : "Fresh from the oven", wait: 900 });
        }
      } else if (S.over) { S.v -= 32 * dt; S.y = Math.max(0, S.y + S.v * dt); S.turn -= dt * 3 * (S.y > 0 ? 1 : 0); }
      else { S.at += 2.2 * dt; S.turn += (2.2 * dt) / R; }
      S.pop.forEach((p) => { p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.2; }); S.pop = S.pop.filter((p) => p.life > 0);
      draw(); S.idle += dt; return S.playing || S.idle < (S.over ? 3 : 60);
    });
    ui.pad("Jump", jump);
    return {
      start() { ui.hud({ label: "metres" }); Object.assign(S, { at: 0, y: 0, v: 0, jumps: 0, speed: 5, things: [], sweets: [], next: 9, bonus: 0, over: false, playing: true, idle: 0, pop: [] }); ui.say(ui.t("Tap to jump"), 1600); wake(); },
      ended() { S.idle = 0; wake(); }, test: { S, jump },
    };
  },
});
