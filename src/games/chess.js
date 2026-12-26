/* Dessert Chess: real chess, with pieces cast like candles in vanilla and in chocolate. The rules and the opponent are in chess-engine.js. */
(function () {
  "use strict";
  const C = window.SEREN_CHESS;
  const NAMES = { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight", P: "Pawn" };
  const picOf = (p) => `ch-${p}`; // rendered by tools/chess_pieces.py

  window.SEREN_GAMES.add({
    id: "chess", name: "Dessert Chess", line: "Vanilla against chocolate", icon: "ch-wN", unit: "wins",
    how: "Real chess, with pieces poured like candles: vanilla with caramel against dark chocolate with cream. Tap a piece, then tap where it goes.",
    extra: `<ul class="ch-key">${Object.entries(NAMES).map(([k, name], i) => `<li><img src="${window.SEREN_GAMES.srcOf(`ch-${i % 2 ? "b" : "w"}${k}`)}" alt="">${name}</li>`).join("")}</ul>`,
    modes: [["easy", "Easy"], ["hard", "Hard"], ["two", "Two players"]],
    make(ui) {
      const { t, esc } = ui;
      const LEVELS = { easy: { depth: 2, ms: 250, slip: 70 }, hard: { depth: 5, ms: 900, slip: 0 } };
      ui.stage.innerHTML = `<div class="ch gm-off"><p class="ch-line"><b id="chSay" aria-live="polite"></b><span class="ch-lost" id="chLostB"></span></p>
        <div class="ch-board" id="chBoard" role="group" aria-label="Chess board"><div class="ch-squares">${Array.from({ length: 64 }, (_, s) => `<button type="button" data-s="${s}" class="${((s >> 3) + s) % 2 ? "dark" : ""}"></button>`).join("")}</div><div class="ch-men" id="chMen" aria-hidden="true"></div></div>
        <p class="ch-line"><span class="ch-lost" id="chLostW"></span><button type="button" class="pill" id="chBack">Undo</button><button type="button" class="pill" id="chQuit">Give up</button></p></div>`;
      const board = ui.stage.querySelector("#chBoard"), men = ui.stage.querySelector("#chMen"), $ = (s) => ui.stage.querySelector(s);
      let g, past, men64, picked, mode, thinking, round = 0, dead;

      function manAt(p, s) {
        const el = document.createElement("span");
        el.className = `ch-p ${p[0]}`; el.innerHTML = `<b><img src="${ui.srcOf(picOf(p))}" alt="" draggable="false"></b>`;
        put(el, s); men.append(el); return el;
      }
      const put = (el, s) => { el.style.transform = `translate(${(s & 7) * 100}%,${(s >> 3) * 100}%)`; el.style.setProperty("--y", s >> 3); }; // --y: nearer pieces stand in front
      function setUp() { men.textContent = ""; men64 = g.b.map((p, s) => (p ? manAt(p, s) : null)); }
      const nameOf = (s) => `${"abcdefgh"[s & 7]}${8 - (s >> 3)}`;

      function show() {
        const last = past.length ? past[past.length - 1].m : null, can = picked === null ? [] : C.moves(g).filter((m) => m.from === picked);
        const check = C.inCheck(g) ? g.b.indexOf(`${g.turn}K`) : -1;
        [...board.querySelectorAll("button")].forEach((b, s) => {
          const p = g.b[s], to = can.some((m) => m.to === s);
          b.classList.toggle("last", !!last && (last.from === s || last.to === s));
          b.classList.toggle("on", picked === s); b.classList.toggle("to", to && !p); b.classList.toggle("take", to && !!p); b.classList.toggle("check", check === s);
          b.setAttribute("aria-label", `${nameOf(s)}${p ? ` ${t(p[0] === "w" ? "Vanilla" : "Chocolate")} ${t(NAMES[p[1]])}` : ""}${to ? ` ${t("can go here")}` : ""}`);
        });
        const lost = (side) => { const now = {}; g.b.forEach((p) => { if (p && p[0] === side) now[p[1]] = (now[p[1]] || 0) + 1; }); return past.filter((x) => x.m.take && x.m.take[0] === side).map((x) => x.m.take).sort((a, b) => C.WORTH[b[1]] - C.WORTH[a[1]]).map((p) => `<img src="${ui.srcOf(picOf(p))}" alt="">`).join(""); };
        $("#chLostB").innerHTML = lost("b"); $("#chLostW").innerHTML = lost("w");
        $("#chBack").disabled = !past.length || thinking;
        const say = check >= 0 ? "Check!" : mode === "two" ? (g.turn === "w" ? "Vanilla to move" : "Chocolate to move") : g.turn === "w" ? "Your move" : "The chef is thinking…";
        if ($("#chSay").dataset.k !== say) { $("#chSay").dataset.k = say; $("#chSay").textContent = say; }
        ui.frame.classList.toggle("ch-flip", mode === "two" && g.turn === "b");
      }
      function move(m) {
        const el = men64[m.from], hit = m.passant ? m.to + (m.piece[0] === "w" ? 8 : -8) : m.to;
        past.push({ g, m }); g = C.play(g, m); picked = null;
        if (men64[hit]) { const gone = men64[hit]; men64[hit] = null; gone.classList.add("gone"); ui.after(260, () => gone.remove()); ui.buzz(15); }
        men64[m.from] = null; men64[m.to] = el; el.classList.add("up"); put(el, m.to); ui.after(280, () => el.classList.remove("up"));
        if (m.castle) { const right = m.to > m.from, a = right ? m.to + 1 : m.to - 2, z = right ? m.to - 1 : m.to + 1; men64[z] = men64[a]; men64[a] = null; put(men64[z], z); }
        if (m.crown) ui.after(260, () => { if (men64[m.to] !== el) return; el.remove(); men64[m.to] = manAt(g.b[m.to], m.to); men64[m.to].classList.add("new"); });
        show();
        if (ended()) return;
        if (mode !== "two" && g.turn === "b") chef();
      }
      function ended() {
        const none = !C.moves(g).length, check = C.inCheck(g), same = past.filter((x) => C.key(x.g) === C.key(g)).length >= 2;
        if (!none && !same && g.half < 100 && !C.bare(g.b)) return false;
        dead = true;
        const won = none && check ? C.other(g.turn) : "";
        if (!won) finish("A draw", none ? "No move is left, so nobody wins." : same ? "The same position came up three times." : "Neither side can win any more.");
        else if (mode === "two") finish("Checkmate!", won === "w" ? "Vanilla wins." : "Chocolate wins.");
        else finish(won === "w" ? "You beat the chef!" : "The chef wins", won === "w" ? "Checkmate. Well played." : "Checkmate. Ask for a rematch.");
        return true;
      }
      function finish(title, note) { dead = true; ui.over({ title, note, keep: false, rank: "Dessert Chess", brag: mode === "two" ? "Play it with me" : "Can you beat the chef?", wait: 1500 }); }
      function chef() {
        thinking = true; show();
        const mine = ++round;
        ui.after(420, () => { // first let the player's own piece arrive
          const seen = (n) => past.some((x) => C.key(x.g) === C.key(n));
          const m = C.think(g, LEVELS[mode], seen);
          if (mine !== round) return;
          thinking = false; move(m);
        });
      }
      ui.on(board, "click", (e) => {
        const b = e.target.closest("button"); if (!b || thinking || dead || ui.state !== "play") return;
        const s = Number(b.dataset.s), p = g.b[s];
        if (picked !== null) { const m = C.moves(g).find((x) => x.from === picked && x.to === s); if (m) { move(m); return; } }
        picked = p && p[0] === g.turn && picked !== s ? s : null; show();
      });
      ui.on($("#chBack"), "click", () => {
        if (thinking || dead || !past.length) return;
        for (let n = mode === "two" ? 1 : 2; n && past.length; n--) g = past.pop().g;
        picked = null; setUp(); show();
      });
      ui.on($("#chQuit"), "click", () => { if (!dead) { round++; thinking = false; finish(mode === "two" ? "Game over" : "The chef wins", "Good game."); } });
      return {
        start(m) { mode = m; ui.hud({}); g = C.begin(); past = []; picked = null; thinking = dead = false; round++; setUp(); show(); },
        stop() { ui.frame.classList.remove("ch-flip"); },
        test: { get g() { return g; } },
        poster(p) { // the board as it ended
          p.fillStyle = "#e6d8cb"; p.fillRect(0, 0, 1080, 1920);
          const q = 118, x0 = 540 - q * 4, y0 = 660;
          p.fillStyle = "#405B67"; p.fillRect(x0 - 16, y0 - 16, q * 8 + 32, q * 8 + 32);
          g.b.forEach((man, s) => {
            const x = x0 + (s & 7) * q, y = y0 + (s >> 3) * q;
            p.fillStyle = ((s >> 3) + s) % 2 ? "#9BB1C6" : "#F4EFE4"; p.fillRect(x, y, q, q);
          });
          g.b.forEach((man, s) => {
            const im = man && ui.pic(picOf(man)); if (!im || !ui.ready(im)) return;
            const w = q * 1.26, h = (w * im.naturalHeight) / im.naturalWidth; p.drawImage(im, x0 + (s & 7) * q + (q - w) / 2, y0 + (s >> 3) * q + q * 0.7 - h * 0.82, w, h);
          });
        },
      };
    },
  });
})();
