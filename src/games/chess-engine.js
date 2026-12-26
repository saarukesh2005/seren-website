/* The rules of chess and a small opponent. No page code here, so tools/chesstest.cjs can check it alone.
   Squares 0 to 63 from a8 to h1; pieces "wK", "bP" …; a move is { from, to, piece, take, castle, passant, crown }. */
(function (root) {
  "use strict";
  const FILE = (s) => s & 7, ROW = (s) => s >> 3;
  const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], SLANT = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ALL = [...STRAIGHT, ...SLANT];
  const other = (c) => (c === "w" ? "b" : "w");

  function begin(fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") {
    const [rows, turn, castle, ep, half] = fen.split(" "), b = Array(64).fill(null);
    let s = 0;
    for (const ch of rows) { if (ch === "/") continue; if (/\d/.test(ch)) s += Number(ch); else b[s++] = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase(); }
    return { b, turn, castle: castle === "-" ? "" : castle, ep: ep === "-" ? -1 : ep.charCodeAt(0) - 97 + (8 - Number(ep[1])) * 8, half: Number(half) || 0 };
  }

  function attacked(b, s, by) { // is this square attacked by that side?
    const x = FILE(s), y = ROW(s), at = (dx, dy) => { const i = x + dx, j = y + dy; return i < 0 || i > 7 || j < 0 || j > 7 ? null : b[j * 8 + i]; };
    const d = by === "w" ? 1 : -1;
    if (at(-1, d) === `${by}P` || at(1, d) === `${by}P`) return true;
    if (KNIGHT.some(([i, j]) => at(i, j) === `${by}N`) || ALL.some(([i, j]) => at(i, j) === `${by}K`)) return true;
    const ray = (dirs, kind) => dirs.some(([i, j]) => { for (let n = 1; n < 8; n++) { const u = x + i * n, v = y + j * n; if (u < 0 || u > 7 || v < 0 || v > 7) return false; const p = b[v * 8 + u]; if (p) return p === by + kind || p === `${by}Q`; } return false; });
    return ray(STRAIGHT, "R") || ray(SLANT, "B");
  }
  const inCheck = (g, side = g.turn) => attacked(g.b, g.b.indexOf(`${side}K`), other(side));

  function play(g, m) {
    const b = g.b.slice(), c = m.piece[0];
    b[m.to] = m.crown ? c + m.crown : m.piece; b[m.from] = null;
    if (m.passant) b[m.to + (c === "w" ? 8 : -8)] = null;
    if (m.castle) { const right = m.to > m.from, r = right ? m.to + 1 : m.to - 2; b[right ? m.to - 1 : m.to + 1] = b[r]; b[r] = null; }
    let castle = g.castle;
    if (castle) [[60, "KQ"], [4, "kq"], [63, "K"], [56, "Q"], [7, "k"], [0, "q"]].forEach(([s, l]) => { if (m.from === s || m.to === s) for (const x of l) castle = castle.replace(x, ""); });
    const pawn = m.piece[1] === "P";
    return { b, turn: other(c), castle, ep: pawn && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1, half: pawn || m.take ? 0 : g.half + 1 };
  }

  function candidates(g, takesOnly) {
    const out = [], { b, turn } = g;
    const add = (from, to, more) => { const m = { from, to, piece: b[from], take: b[to], ...more }; if (!takesOnly || m.take || m.crown || m.passant) out.push(m); };
    for (let s = 0; s < 64; s++) {
      const p = b[s]; if (!p || p[0] !== turn) continue;
      const x = FILE(s), y = ROW(s), kind = p[1];
      if (kind === "P") {
        const d = turn === "w" ? -8 : 8, last = turn === "w" ? 0 : 7, first = turn === "w" ? 6 : 1;
        const step = (to, more) => { if (ROW(to) === last) ["Q", "R", "B", "N"].forEach((crown) => add(s, to, { ...more, crown })); else add(s, to, more); };
        if (!b[s + d]) { step(s + d); if (y === first && !b[s + 2 * d]) add(s, s + 2 * d); }
        [-1, 1].forEach((i) => { if (x + i < 0 || x + i > 7) return; const to = s + d + i; if (b[to] && b[to][0] !== turn) step(to); else if (to === g.ep) add(s, to, { passant: true, take: other(turn) + "P" }); });
      } else {
        const far = kind === "N" || kind === "K" ? 1 : 7;
        (kind === "N" ? KNIGHT : kind === "R" ? STRAIGHT : kind === "B" ? SLANT : ALL).forEach(([i, j]) => {
          for (let n = 1; n <= far; n++) { const u = x + i * n, v = y + j * n; if (u < 0 || u > 7 || v < 0 || v > 7) break; const to = v * 8 + u; if (b[to]) { if (b[to][0] !== turn) add(s, to); break; } add(s, to); }
        });
        if (kind === "K" && !takesOnly && g.castle) {
          const [K, Q] = turn === "w" ? ["K", "Q"] : ["k", "q"], safe = (...a) => a.every((q) => !attacked(b, q, other(turn)));
          if (g.castle.includes(K) && !b[s + 1] && !b[s + 2] && safe(s, s + 1, s + 2)) add(s, s + 2, { castle: true });
          if (g.castle.includes(Q) && !b[s - 1] && !b[s - 2] && !b[s - 3] && safe(s, s - 1, s - 2)) add(s, s - 2, { castle: true });
        }
      }
    }
    return out;
  }
  const moves = (g, takesOnly) => candidates(g, takesOnly).filter((m) => !inCheck(play(g, m), g.turn));

  /* ---------- the opponent: looks a few moves ahead, further while there is time ---------- */
  const WORTH = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  function value(g) { // for the side to move
    let v = 0, big = 0;
    for (const p of g.b) if (p && p[1] !== "P" && p[1] !== "K") big += WORTH[p[1]];
    for (let s = 0; s < 64; s++) {
      const p = g.b[s]; if (!p) continue;
      const x = FILE(s), y = p[0] === "w" ? 7 - ROW(s) : ROW(s), mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); // y: steps forward
      let w = WORTH[p[1]];
      if (p[1] === "P") w += y * y * 1.6 + (x > 1 && x < 6 ? mid * 7 : 0);
      else if (p[1] === "N") w += mid * 13; else if (p[1] === "B") w += mid * 7 + (y ? 8 : 0); else if (p[1] === "Q") w += mid * 2;
      else if (p[1] === "R") w += y === 6 ? 20 : 0;
      else w += big > 2600 ? (y ? -y * 18 : x > 5 || x < 3 ? 26 : 0) : mid * 11;
      v += p[0] === g.turn ? w : -w;
    }
    return v;
  }
  const sorted = (list) => list.sort((a, b) => gain(b) - gain(a));
  const gain = (m) => (m.take ? 10 * WORTH[m.take[1]] - WORTH[m.piece[1]] + 2000 : 0) + (m.crown === "Q" ? 9000 : 0);
  function calm(g, a, z) { // captures only, until the position is quiet
    const v = value(g); if (v >= z) return v; if (v > a) a = v;
    for (const m of sorted(candidates(g, true))) { const n = play(g, m); if (inCheck(n, g.turn)) continue; const w = -calm(n, -z, -a); if (w >= z) return w; if (w > a) a = w; }
    return a;
  }
  function look(g, depth, a, z, end, ply) {
    if (Date.now() > end) throw look;
    if (depth <= 0) return calm(g, a, z);
    let any = false;
    for (const m of sorted(candidates(g))) {
      const n = play(g, m); if (inCheck(n, g.turn)) continue;
      any = true;
      const w = -look(n, depth - 1, -z, -a, end, ply + 1);
      if (w >= z) return w; if (w > a) a = w;
    }
    return any ? a : inCheck(g) ? -100000 + ply : 0;
  }
  // level: { depth, ms, slip }; slip = how far below the best a move may be and still be chosen
  function think(g, { depth = 3, ms = 500, slip = 0 } = {}, seen = () => 0) {
    const end = Date.now() + ms;
    let list = moves(g).map((m) => ({ m, v: gain(m) / 100 + Math.random() }));
    for (let d = 1; d <= depth; d++) {
      try {
        list.sort((a, b) => b.v - a.v);
        const next = [];
        let a = -1e9;
        for (const { m } of list) {
          const n = play(g, m), v = -look(n, d - 1, -1e9, -(a - slip - 12), end, 1) + Math.random() * 6 - (seen(n) ? 40 : 0);
          next.push({ m, v }); if (v > a) a = v;
        }
        list = next;
      } catch (e) { if (e !== look) throw e; break; }
    }
    list.sort((a, b) => b.v - a.v);
    const good = list.filter((x) => x.v >= list[0].v - slip);
    return good[Math.floor(Math.random() * good.length)].m;
  }
  const key = (g) => g.b.map((p) => p || "-").join("") + g.turn + g.castle + g.ep;
  function bare(b) { // too little left for anyone to win
    const left = b.filter((p) => p && p[1] !== "K").map((p) => p[1]);
    return !left.length || (left.length === 1 && /[NB]/.test(left[0]));
  }
  root.SEREN_CHESS = { begin, play, moves, inCheck, think, key, bare, other, WORTH };
})(typeof window !== "undefined" ? window : globalThis);
