/* Repeat the Recipe: the chef taps the steps, you tap them back. One step more every time. */
window.SEREN_GAMES.add({
  id: "recipe", name: "Repeat the Recipe", line: "Watch the chef, then copy", icon: "croissant-butter", unit: "steps",
  how: "The chef shows a recipe, one dessert at a time. Tap the same desserts in the same order. Every round adds one step.",
  make(ui) {
    const PADS = [["croissant-butter", "#F1DDB8"], ["fruit-raspberry", "#F0C9CB"], ["choux-matcha", "#D3E0BE"], ["fruit-blueberry", "#C4D3E8"]];
    ui.stage.innerHTML = `<div class="gb gm-off"><p class="rr-line" aria-live="polite"></p><div class="rr">${PADS.map(([x, c], i) => `<button type="button" data-i="${i}" style="--c:${c}" aria-label="${i + 1}"><img src="${ui.srcOf(`t-${x}`)}" alt="" draggable="false"></button>`).join("")}</div></div>`;
    const line = ui.stage.querySelector(".rr-line"), pads = [...ui.stage.querySelectorAll("button")];
    let steps, at, mine = false, best, round = 0;
    const light = (i, ms) => { pads[i].classList.add("on"); ui.after(ms, () => pads[i].classList.remove("on")); };
    async function show() {
      const r = round; mine = false; line.textContent = "Watch the chef"; steps.push(Math.floor(Math.random() * 4)); at = 0;
      const beat = Math.max(230, 560 - steps.length * 26);
      await ui.wait(650);
      for (const i of steps) { if (r !== round) return; light(i, beat * 0.72); await ui.wait(beat); }
      if (r !== round) return; mine = true; line.textContent = "Your turn";
    }
    function press(i) {
      if (!mine) return;
      if (steps[at] !== i) {
        mine = false; round++; ui.buzz(80); line.textContent = "The chef shakes their head"; const right = steps[at]; light(right, 900);
        ui.over({ score: best, rank: best >= 12 ? "Head chef's memory" : best >= 7 ? "Sous-chef" : "Kitchen helper", wait: 1300 }); return;
      }
      light(i, 170); ui.buzz(8); at++;
      if (at === steps.length) { best = at; ui.score(best); mine = false; if (best % 5 === 0) ui.say(ui.t("Perfect")); show(); }
    }
    ui.on(ui.stage, "pointerdown", (e) => { const b = e.target.closest(".rr button"); if (b) { e.preventDefault(); press(Number(b.dataset.i)); } });
    ui.on(ui.stage, "click", (e) => { const b = e.target.closest(".rr button"); if (b && e.detail === 0) press(Number(b.dataset.i)); });
    return { start() { round++; ui.hud({ label: "steps" }); pads.forEach((b) => b.classList.remove("on")); steps = []; best = 0; show(); }, test: { press, get can() { return mine; }, get next() { return best >= 8 ? (steps[at] + 1) % 4 : steps[at]; } } };
  },
});
