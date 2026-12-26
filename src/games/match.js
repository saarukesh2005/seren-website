/* Bonbon Match: swap two neighbours to line up three or more. One minute. */
window.SEREN_GAMES.add({
  id: "match", name: "Bonbon Match", line: "Line up three, watch them melt", icon: "bonbon-caramel", unit: "points",
  how: "Swap two neighbours to line up three or more of the same chocolate. Longer lines and chains score much more. You have one minute.",
  make(ui) {
    const N = 7, TIME = 60, KINDS = ["bonbon-caramel", "bonbon-coconut", "bonbon-coffee", "truffle-classic", "choux-matcha", "fruit-blueberry"];
    ui.stage.innerHTML = `<div class="gb gm-off"><div class="bm" role="group" aria-label="Chocolates"></div></div>`;
    const box = ui.stage.querySelector(".bm");
    let cells, left, points, busy, picked, playing = false, from = null;
    const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? null : cells[y * N + x]);
    const place = (el, x, y) => { el.style.transform = `translate(${x * 100}%,${y * 100}%)`; el.dataset.x = x; el.dataset.y = y; };
    function piece(kind, x, y) {
      const el = document.createElement("button"); el.type = "button"; el.className = "bm-p"; el.innerHTML = `<img src="${ui.srcOf(`t-${KINDS[kind]}`)}" alt="" draggable="false">`;
      el.setAttribute("aria-label", `${ui.t("Chocolate")} ${kind + 1}`);
      place(el, x, y); box.append(el); return { kind, el };
    }
    function lines() {
      const hit = new Set();
      const run = (get, put) => { for (let a = 0; a < N; a++) { let s = 0; for (let b = 1; b <= N; b++) { const p = b < N ? get(a, b) : null, q = get(a, s); if (p && q && p.kind === q.kind) continue; if (b - s >= 3) for (let k = s; k < b; k++) hit.add(put(a, k)); s = b; } } };
      run((a, b) => at(b, a), (a, b) => a * N + b); run((a, b) => at(a, b), (a, b) => b * N + a);
      return hit;
    }
    function canMove() {
      for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) {
        if (j >= N * N || (j === i + 1 && j % N === 0)) continue;
        [cells[i], cells[j]] = [cells[j], cells[i]]; const ok = lines().size > 0; [cells[i], cells[j]] = [cells[j], cells[i]];
        if (ok) return true;
      }
      return false;
    }
    function fill() {
      do {
        box.textContent = ""; cells = [];
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          let k; do k = Math.floor(Math.random() * KINDS.length); while ((x > 1 && at(x - 1, y).kind === k && at(x - 2, y).kind === k) || (y > 1 && cells[(y - 1) * N + x].kind === k && cells[(y - 2) * N + x].kind === k));
          cells.push(piece(k, x, y));
        }
      } while (!canMove());
    }
    async function settle() {
      let chain = 0;
      for (let hit = lines(); hit.size; hit = lines()) {
        chain++; const gain = hit.size * 10 * chain + Math.max(0, hit.size - 3) * 10;
        points += gain; ui.score(points); ui.buzz(12);
        if (chain > 1) ui.say(`${ui.t("Chain")} ×${chain}`, 800); else if (hit.size > 3) ui.say(`+${gain}`, 700);
        hit.forEach((i) => cells[i].el.classList.add("pop"));
        await ui.wait(230);
        hit.forEach((i) => { cells[i].el.remove(); cells[i] = null; });
        for (let x = 0; x < N; x++) {
          let to = N - 1;
          for (let y = N - 1; y >= 0; y--) { const p = cells[y * N + x]; if (!p) continue; if (y !== to) { cells[to * N + x] = p; cells[y * N + x] = null; } to--; }
          for (let k = 0; to - k >= 0; k++) cells[(to - k) * N + x] = piece(Math.floor(Math.random() * KINDS.length), x, -1 - k);
        }
        void box.offsetWidth; // the new ones start above the tray
        cells.forEach((p, i) => place(p.el, i % N, Math.floor(i / N)));
        await ui.wait(290);
      }
      if (playing && !canMove()) { ui.say(ui.t("Fresh tray")); fill(); }
    }
    async function swap(x, y, u, v) {
      const a = at(x, y), b = at(u, v); if (!a || !b || busy || !playing) return;
      busy = true; if (picked) picked.el.classList.remove("on"); picked = null;
      const flip = () => { const i = y * N + x, j = v * N + u; [cells[i], cells[j]] = [cells[j], cells[i]]; place(cells[i].el, x, y); place(cells[j].el, u, v); };
      flip(); await ui.wait(200);
      if (lines().size) await settle(); else { flip(); await ui.wait(200); }
      busy = false; if (left <= 0) end();
    }
    const cellOf = (el) => [Number(el.dataset.x), Number(el.dataset.y)];
    function pick(el) {
      const [x, y] = cellOf(el), p = at(x, y);
      if (picked && picked !== p) { const [u, v] = cellOf(picked.el); if (Math.abs(u - x) + Math.abs(v - y) === 1) { swap(u, v, x, y); return; } picked.el.classList.remove("on"); }
      picked = picked === p ? null : p; p.el.classList.toggle("on", picked === p);
    }
    // drag towards a neighbour, or tap one and then the other
    ui.on(box, "pointerdown", (e) => { const el = e.target.closest(".bm-p"); if (el && !busy && playing) from = { el, x: e.clientX, y: e.clientY }; });
    ui.on(document, "pointermove", (e) => {
      if (!from || busy) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      const [x, y] = cellOf(from.el); from = null; if (Math.abs(dx) > Math.abs(dy)) swap(x, y, x + Math.sign(dx), y); else swap(x, y, x, y + Math.sign(dy));
    });
    ui.on(document, "pointerup", () => { if (from) { const el = from.el; from = null; if (!busy && playing) pick(el); } });
    ui.on(document, "pointercancel", () => { from = null; });
    ui.on(box, "keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !busy && playing) { e.preventDefault(); pick(e.target.closest(".bm-p")); } });
    function end() { playing = false; ui.over({ score: points, rank: points >= 1500 ? "Master chocolatier" : points >= 700 ? "Chocolate maker" : "Sweet beginning" }); }
    const wake = ui.loop((dt) => { if (!playing) return false; left -= dt; ui.time(left, TIME); if (left <= 0) { if (!busy) end(); return false; } return true; });
    fill();
    return { start() { ui.hud({ label: "points", time: TIME }); left = TIME; points = 0; busy = false; picked = null; playing = true; fill(); wake(); }, test: { swap, get cells() { return cells; }, lines, N, get busy() { return busy; } } };
  },
});
