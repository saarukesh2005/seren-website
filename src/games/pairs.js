/* Twin Trays: turn two covers at a time and find the pairs. Three trays, each bigger, before the time is up. */
window.SEREN_GAMES.add({
  id: "pairs", name: "Twin Trays", line: "Lift the covers, find the pairs", icon: "bomb-tiramisu", unit: "pairs",
  how: "Every dessert has a twin. Lift two covers at a time and remember what was under them. Clear as many trays as you can in 75 seconds.",
  make(ui) {
    const TIME = 75, ALL = ["fruit-mango", "fruit-pear", "fruit-coffee", "fruit-raspberry", "fruit-coconut", "ent-hazelnut", "ent-blossom", "bomb-tiramisu", "bomb-chocolate", "cookie-seasalt", "cookie-matcha", "croissant-butter", "choux-matcha", "toast-classic", "bonbon-caramel", "madeleine-pistachio"];
    const TRAYS = [[3, 4], [4, 4], [4, 5]]; // columns, rows
    ui.stage.innerHTML = `<div class="gb gm-off"><div class="tt"></div></div>`;
    const tray = ui.stage.querySelector(".tt");
    let left, found, round, open, busy, togo, playing = false;
    function lay() {
      const [cols, rows] = TRAYS[Math.min(round, TRAYS.length - 1)], n = (cols * rows) / 2;
      const cards = ui.mixed(ui.mixed(ALL).slice(0, n).flatMap((x) => [x, x]));
      open = []; busy = false; togo = n;
      tray.style.setProperty("--c", cols); tray.style.setProperty("--r", rows);
      tray.innerHTML = cards.map((x, i) => `<button type="button" data-x="${x}" aria-label="${ui.t("Covered")} ${i + 1}" style="--i:${i}"><span><i><svg viewBox="0 0 345 352" aria-hidden="true"><use href="#mark"/></svg></i><img src="${ui.srcOf(`t-${x}`)}" alt=""></span></button>`).join("");
    }
    ui.on(tray, "click", (e) => {
      const b = e.target.closest("button"); if (!b || busy || !playing || b.classList.contains("up")) return;
      b.classList.add("up"); open.push(b);
      if (open.length < 2) return;
      const [a, c] = open; open = [];
      if (a.dataset.x === c.dataset.x) {
        found++; togo--; ui.score(found); ui.buzz(15);
        ui.after(260, () => { a.classList.add("ok"); c.classList.add("ok"); });
        if (!togo) { busy = true; round++; left = Math.min(TIME, left + 12); ui.say(ui.t("Tray cleared! +12 seconds")); ui.after(1000, () => { if (playing) lay(); }); }
      } else { busy = true; ui.after(720, () => { a.classList.remove("up"); c.classList.remove("up"); busy = false; }); }
    });
    const wake = ui.loop((dt) => {
      if (!playing) return false;
      left -= dt; ui.time(left, TIME);
      if (left <= 0) { playing = false; ui.over({ score: found, rank: found >= 26 ? "Never forgets a dessert" : found >= 14 ? "Sharp eyes" : "Warming up" }); return false; }
      return true;
    });
    return { start() { ui.hud({ label: "pairs", time: TIME }); left = TIME; found = round = 0; playing = true; lay(); wake(); } };
  },
});
