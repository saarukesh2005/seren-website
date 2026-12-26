/* Rush Counter: guests ask for desserts; tap them on the shelf before the guest leaves. */
window.SEREN_GAMES.add({
  id: "rush", name: "Rush Counter", line: "Serve every guest in time", icon: "choux-matcha", unit: "guests",
  how: "You run the counter now. Tap the desserts on each guest's ticket. A wrong dessert costs time, and three guests who leave end the day.",
  make(ui) {
    const { t } = ui, SHELF = ["fruit-mango", "ent-hazelnut", "croissant-butter", "cookie-seasalt", "bomb-vanilla", "choux-matcha", "toast-classic", "bonbon-caramel", "fruit-pear"], LIVES = 3, SEATS = 3;
    ui.stage.innerHTML = `<div class="gb rc gm-off"><div class="rc-guests" aria-live="off"></div><div class="rc-shelf" role="group" aria-label="${t("Shelf")}">${SHELF.map((x) => `<button type="button" data-x="${x}" aria-label="${x.replace(/-/g, " ")}"><img src="${ui.srcOf(`t-${x}`)}" alt="" draggable="false"></button>`).join("")}</div></div>`;
    const seats = ui.stage.querySelector(".rc-guests"), shelf = ui.stage.querySelector(".rc-shelf");
    let guests, served, lives, next, clock, playing = false;
    function arrive() {
      const i = guests.findIndex((x) => !x); if (i < 0) return;
      const size = Math.min(4, 1 + Math.floor(Math.random() * Math.min(3.99, 1.6 + served * 0.11))), wants = Array.from({ length: size }, () => ui.any(SHELF));
      const el = document.createElement("div"); el.className = "rc-guest"; el.style.gridColumn = i + 1;
      el.innerHTML = `<div class="rc-want">${wants.map((x) => `<img src="${ui.srcOf(`t-${x}`)}" alt="">`).join("")}</div><u><i></i></u>`; seats.append(el);
      const total = Math.max(5.5, 11.5 - served * 0.14) + size * 1.1;
      guests[i] = { el, wants, got: wants.map(() => false), left: total, total, bar: el.querySelector("i") };
    }
    function leave(i, happy) { const c = guests[i]; guests[i] = null; c.el.classList.add(happy ? "yes" : "no"); ui.after(330, () => c.el.remove()); next = Math.min(next, 0.5); }
    ui.on(shelf, "pointerdown", (e) => { const b = e.target.closest("button"); if (b) { e.preventDefault(); serve(b); } });
    ui.on(shelf, "click", (e) => { if (e.detail === 0) serve(e.target.closest("button")); }); // the keyboard
    function serve(b) {
      if (!playing || !b) return; const x = b.dataset.x;
      const order = guests.map((c, i) => [c, i]).filter(([c]) => c && c.wants.some((w, k) => w === x && !c.got[k])).sort((a, c) => a[0].left - c[0].left)[0]; // the guest who has waited longest
      b.animate([{ transform: "scale(.86)" }, { transform: "none" }], { duration: 200 });
      if (!order) { guests.forEach((c) => { if (c) { c.left -= 1; c.el.animate([{ transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: 160 }); } }); ui.buzz(40); return; }
      const [c, i] = order, k = c.wants.findIndex((w, n) => w === x && !c.got[n]); c.got[k] = true; c.el.querySelectorAll("img")[k].classList.add("got"); ui.buzz(8);
      if (c.got.every(Boolean)) { served++; ui.score(served); leave(i, true); if (served % 10 === 0) ui.say(`${served}!`, 900); }
    }
    const wake = ui.loop((dt) => {
      if (!playing) return false;
      clock += dt; next -= dt; if (next <= 0) { arrive(); next = Math.max(1.15, 3.2 - served * 0.06); }
      guests.forEach((c, i) => { if (!c) return; c.left -= dt; const k = Math.max(0, c.left / c.total); c.bar.style.transform = `scaleX(${k})`; c.el.classList.toggle("late", k < 0.3); if (c.left <= 0) { lives--; ui.lives(lives); leave(i, false); ui.say(t("A guest left"), 800); } });
      if (lives <= 0) { playing = false; ui.over({ score: served, rank: served >= 40 ? "Counter captain" : served >= 18 ? "Friday-night ready" : "First day at work" }); return false; }
      return true;
    });
    return { start() { ui.hud({ label: "guests", lives: LIVES }); seats.textContent = ""; guests = Array(SEATS).fill(null); served = 0; lives = LIVES; next = 0; clock = 0; playing = true; wake(); }, test: { get guests() { return guests; }, serve, shelf } };
  },
});
