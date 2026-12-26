/* Sweet Merge: drop desserts into the box; two of the same join into the next bigger one. It ends when the box is full. */
window.SEREN_GAMES.add({
  id: "merge", name: "Sweet Merge", line: "Two of a kind make a bigger one", icon: "fruit-raspberry", unit: "points",
  how: "Slide to aim, let go to drop. Two of the same dessert join into the next bigger one. Can you make the Mango before the box is full?",
  make(ui) {
    // picture, radius (the box is 1 wide), how large the picture is drawn compared with the circle
    const KINDS = [["t-fruit-coffee", 0.042, 2.2], ["t-bonbon-caramel", 0.056, 2.15], ["t-truffle-classic", 0.072, 2.08], ["t-cookie-seasalt", 0.09, 2.08], ["t-bomb-vanilla", 0.109, 2.08], ["t-choux-matcha", 0.13, 2.12], ["t-cookie-matcha", 0.152, 2.06], ["t-fruit-raspberry", 0.176, 2.12], ["t-fruit-mango", 0.205, 2.2]];
    const TALL = 1.28, LINE = 0.2;
    let W = 0, H = 0, wake = null; const { g } = ui.canvas((w, h) => { W = w; H = h; if (wake) wake(); });
    const S = { items: [], next: 0, after: 0, x: 0.5, wait: 0, points: 0, top: 0, over: 0, playing: false, bits: [], idle: 0 };
    const field = () => { const y = 78, u = Math.max(60, Math.min(W - 28, 470, (H - y - 24) / TALL)); return { u, x: (W - u) / 2, y: y + Math.max(0, (H - y - 24 - u * TALL) / 2) }; };
    const fresh = () => Math.floor(Math.random() * Math.min(4, 2 + S.points / 60));
    const item = (k, x, y) => ({ k, x, y, px: x, py: y, r: KINDS[k][1], a: 0, va: 0, age: 0, grow: 0 });
    const aim = (x) => { if (x === undefined) return; const f = field(); S.x = (x - f.x) / f.u; };
    function drop(x) { if (!S.playing || S.wait > 0) return; if (x !== undefined) S.x = x; const r = KINDS[S.next][1]; S.items.push(item(S.next, ui.clamp(S.x, r, 1 - r), 0.06)); S.next = S.after; S.after = fresh(); S.wait = 0.45; ui.buzz(6); }
    let down = false;
    ui.pad("Drop the dessert", (x) => { if (x === undefined) drop(); else { aim(x); down = true; } }, (x) => aim(x), () => { if (down) { down = false; drop(); } });
    ui.on(document, "keydown", (e) => { if (e.key === "ArrowLeft") S.x = Math.max(0, S.x - 0.06); if (e.key === "ArrowRight") S.x = Math.min(1, S.x + 0.06); });
    function step(dt) { // positions remember where they were, so pushing circles apart also changes their speed
      for (const o of S.items) { const vx = (o.x - o.px) * 0.992, vy = (o.y - o.py) * 0.998; o.px = o.x; o.py = o.y; o.x += ui.clamp(vx, -0.02, 0.02); o.y += ui.clamp(vy, -0.03, 0.03) + 3.4 * dt * dt; }
      for (let n = 0; n < 5; n++) {
        for (let i = 0; i < S.items.length; i++) for (let j = i + 1; j < S.items.length; j++) {
          const a = S.items[i], b = S.items[j], dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= R * R) continue;
          if (a.k === b.k && a.k < KINDS.length - 1 && !a.gone && !b.gone) { a.gone = b.gone = true; S.made.push([a, b]); continue; }
          if (a.gone || b.gone) continue;
          const d = Math.sqrt(d2) || 1e-6, push = ((R - d) / d) * 0.5, ma = a.r * a.r, mb = b.r * b.r, wa = (2 * mb) / (ma + mb), wb = 2 - wa; a.x -= dx * push * wa; a.y -= dy * push * wa; b.x += dx * push * wb; b.y += dy * push * wb;
          const slip = ((b.x - b.px - a.x + a.px) * -dy + (b.y - b.py - a.y + a.py) * dx) / d; a.va += slip * 0.02; b.va += slip * 0.02;
        }
        for (const o of S.items) { if (o.x < o.r) o.x = o.r; if (o.x > 1 - o.r) o.x = 1 - o.r; if (o.y > TALL - o.r) { o.y = TALL - o.r; o.px += (o.x - o.px) * 0.05; } }
      }
      for (const [a, b] of S.made.splice(0)) {
        const k = a.k + 1, o = item(k, (a.x + b.x) / 2, (a.y + b.y) / 2); o.grow = 1; o.age = 1; S.items = S.items.filter((q) => q !== a && q !== b); S.items.push(o); S.points += (k * (k + 1)) / 2; ui.score(S.points); ui.buzz(12);
        for (let i = 0; i < 8; i++) S.bits.push({ x: o.x, y: o.y, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.6) * 1.2, r: 0.006 + Math.random() * 0.008, c: ui.any(["#D9B66B", "#fff", "#90ADCB"]), life: 0.6 });
        if (k > S.top) { S.top = k; if (k === KINDS.length - 1) ui.say(ui.t("You made the Mango!"), 1800); else if (k > 4) ui.say(ui.t("New dessert!"), 900); }
      }
    }
    S.made = [];
    function draw() {
      const f = field(), c = g.createLinearGradient(0, 0, 0, H); c.addColorStop(0, "#f7f0de"); c.addColorStop(1, "#d5e0ea"); g.fillStyle = c; g.fillRect(0, 0, W, H);
      const X = (x) => f.x + x * f.u, Y = (y) => f.y + y * f.u; g.fillStyle = "#90ADCB"; g.beginPath(); if (g.roundRect) g.roundRect(X(0) - 9, Y(LINE) - 4, f.u + 18, (TALL - LINE) * f.u + 13, [4, 4, 22, 22]); else g.rect(X(0) - 9, Y(LINE), f.u + 18, (TALL - LINE) * f.u + 9); g.fill(); g.fillStyle = "#fdfaf3"; g.fillRect(X(0), Y(LINE) - 4, f.u, (TALL - LINE) * f.u + 4);
      g.strokeStyle = S.over > 0.4 ? "#c25a4a" : "rgba(64,91,103,.35)"; g.setLineDash([7, 7]); g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), Y(LINE)); g.lineTo(X(1), Y(LINE)); g.stroke(); g.setLineDash([]);
      if (S.playing) { const r = KINDS[S.next][1], x = ui.clamp(S.x, r, 1 - r); g.strokeStyle = "rgba(64,91,103,.22)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(x), Y(0.06)); g.lineTo(X(x), Y(TALL)); g.stroke(); if (S.wait <= 0.2) ui.put(g, KINDS[S.next][0], X(x), Y(0.06), r * KINDS[S.next][2] * f.u); ui.put(g, KINDS[S.after][0], W - 40, 38, 34); }
      S.items.forEach((o) => ui.put(g, KINDS[o.k][0], X(o.x), Y(o.y), o.r * KINDS[o.k][2] * f.u * (1 - o.grow * 0.35), o.a));
      S.bits.forEach((p) => { g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.beginPath(); g.arc(X(p.x), Y(p.y), p.r * f.u, 0, 7); g.fill(); }); g.globalAlpha = 1;
    }
    let rest = 0;
    wake = ui.loop((dt) => {
      S.wait -= dt; rest += dt; const T = 1 / 120; while (rest >= T) { rest -= T; step(T); }
      S.items.forEach((o) => { o.age += dt; o.grow = Math.max(0, o.grow - dt * 5); const roll = (o.x - o.px) / o.r; o.a += roll * 0.9; });
      S.bits.forEach((p) => { p.vy += 2.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); S.bits = S.bits.filter((p) => p.life > 0);
      if (S.playing) {
        S.over = S.items.some((o) => o.age > 1.2 && o.y - o.r < LINE) ? S.over + dt : 0;
        if (S.over > 1.6) { S.playing = false; S.idle = 0; ui.over({ score: S.points, rank: S.top === KINDS.length - 1 ? "Made the Mango" : S.top >= 6 ? "Almost the Mango" : "The box is full" }); }
      }
      draw(); S.idle += dt; return S.playing || S.idle < 3;
    });
    [[7, 0.3, 1.05], [5, 0.72, 1.1], [3, 0.6, 0.8], [2, 0.85, 0.85]].forEach(([k, x, y]) => S.items.push(item(k, x, y)));
    ui.load(KINDS.map((k) => k[0])).then(() => { if (ui.alive()) { S.idle = 0; wake(); } });
    return { start() { ui.hud({ label: "points" }); Object.assign(S, { items: [], points: 0, top: 0, over: 0, wait: 0, playing: true, bits: [], made: [], next: 0 }); S.after = fresh(); S.x = 0.5; ui.say(ui.t("Slide and let go"), 1600); wake(); },
      test: { S, drop, get can() { return S.playing && S.wait <= 0; }, good() { const same = S.items.filter((o) => o.k === S.next).sort((a, b) => a.y - b.y)[0]; return same ? same.x : Math.random(); } },
      poster(p) { p.fillStyle = "#e6d8cb"; p.fillRect(0, 0, 1080, 1920); const u = 860, x0 = 110, y0 = 600; p.fillStyle = "#90ADCB"; p.fillRect(x0 - 20, y0 + LINE * u - 10, u + 40, (TALL - LINE) * u + 34); p.fillStyle = "#fdfaf3"; p.fillRect(x0, y0 + LINE * u - 10, u, (TALL - LINE) * u + 10); S.items.forEach((o) => ui.put(p, KINDS[o.k][0], x0 + o.x * u, y0 + o.y * u, o.r * KINDS[o.k][2] * u, o.a)); } };
  },
});
