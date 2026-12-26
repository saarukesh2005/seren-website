/* Guess the Dessert: starts very close and slowly moves back. The sooner you know it, the more it is worth. */
window.SEREN_GAMES.add({
  id: "guess", name: "Guess the Dessert", line: "One bite of the picture. Which is it?", icon: "ent-blossom", unit: "points",
  how: "We start very close to one of our desserts and slowly move back. Pick its name as early as you dare. Ten desserts, up to 100 points each.",
  make(ui) {
    const M = window.SEREN_MENU, ROUNDS = 10, TIME = 9;
    const ALL = [M.bomboloni, M.cookies, M.fruit, M.entremets, M.pastry, M.chocolates.bonbons, M.chocolates.truffles].flatMap((list, kind) => list.filter((x) => x.img && !/^(cookie-redvelvet|fruit-strawberry|bomb-miso|choux-classic|tart-|tiramisu)/.test(x.img)).map((x) => ({ name: x.name, pic: x.img, kind })));
    ui.stage.innerHTML = `<div class="gb gm-off"><div class="gd-pic"><img alt="${ui.t("Which dessert is this?")}" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div><div class="gd-bar"><i></i></div><div class="gd-ask"></div></div>`;
    const img = ui.stage.querySelector("img"), bar = ui.stage.querySelector(".gd-bar i"), ask = ui.stage.querySelector(".gd-ask");
    let list, n, points, left, can = false, now, spot, names;
    const zoom = () => { const k = left / TIME, z = 1 + 5.2 * k * k; img.style.transform = `scale(${z}) translate(${spot[0] * (1 - 1 / z)}%,${spot[1] * (1 - 1 / z)}%)`; bar.style.transform = `scaleX(${k})`; };
    async function next() {
      if (n >= ROUNDS) { ui.over({ score: points, rank: points >= 750 ? "Knows every tray" : points >= 450 ? "A true regular" : "Time for a tasting", wait: 100 }); return; }
      now = list[n++]; const near = ui.mixed(ALL.filter((x) => x !== now && x.name !== now.name && x.kind === now.kind)), far = ui.mixed(ALL.filter((x) => x.kind !== now.kind));
      names = ui.mixed([now, ...[...near, ...far].slice(0, 3)]);
      const name = ui.srcOf(`t-${now.pic}`); await ui.load([`t-${now.pic}`]); if (!ui.alive()) return;
      spot = [(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 34]; left = TIME; img.src = name; zoom();
      ask.innerHTML = names.map((x, i) => `<button type="button" data-i="${i}">${ui.esc(x.name)}</button>`).join(""); can = true; ui.tell(`${n} / ${ROUNDS}`); wake();
    }
    function pick(i) {
      if (!can) return; can = false;
      const right = i >= 0 && names[i] === now, worth = right ? Math.max(20, Math.round((left / TIME) * 100)) : 0, all = [...ask.children];
      points += worth; ui.score(points); all[names.indexOf(now)].classList.add("yes"); if (i >= 0 && !right) all[i].classList.add("no");
      ui.buzz(right ? 15 : 50); ui.say(right ? `+${worth}` : i < 0 ? ui.t("Too slow") : ui.t("Not this one"), 900);
      img.style.transition = "transform .45s"; img.style.transform = "none"; ui.after(1250, () => { img.style.transition = ""; next(); });
    }
    ui.on(ask, "click", (e) => { const b = e.target.closest("button"); if (b) pick(Number(b.dataset.i)); });
    const wake = ui.loop((dt) => { if (!can) return false; left = Math.max(0, left - dt); zoom(); if (!left) pick(-1); return can; });
    return { start() { ui.hud({ label: "points" }); list = ui.mixed(ALL); n = points = 0; ask.textContent = ""; next(); }, test: { pick, get can() { return can; }, get right() { return names.indexOf(now); } }, poster(p, arch) { arch(p); if (now) ui.put(p, `t-${now.pic}`, 540, 1220, 640); } };
  },
});
