/* Checks the chess rules against the known number of positions (perft), and that the computer finds simple mates. */
require("../src/games/chess-engine.js");
const C = globalThis.SEREN_CHESS;
const count = (g, d) => (d === 0 ? 1 : C.moves(g).reduce((n, m) => n + count(C.play(g, m), d - 1), 0));
const CASES = [
  [undefined, 3, 8902],
  ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", 3, 97862],
  ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", 4, 43238],
  ["r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", 3, 9467],
  ["rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", 3, 62379],
];
let bad = 0;
for (const [fen, d, want] of CASES) { const n = count(C.begin(fen), d); if (n !== want) bad++; console.log(n === want ? "PASS" : "FAIL", "positions", n, "expected", want); }
for (const [fen, to] of [["6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", 0], ["6k1/8/6K1/8/8/8/8/7Q w - - 0 1", null]]) {
  const g = C.begin(fen), n = C.play(g, C.think(g, { depth: 3, ms: 3000 })), ok = C.inCheck(n) && !C.moves(n).length; if (!ok) bad++; console.log(ok ? "PASS" : "FAIL", "finds the mate");
}
let g = C.begin(), n = 0, most = 0; // a whole game against itself
while (C.moves(g).length && g.half < 100 && !C.bare(g.b) && n < 60) { const a = Date.now(); g = C.play(g, C.think(g, { depth: 4, ms: 300 })); most = Math.max(most, Date.now() - a); n++; }
console.log(most < 600 ? "PASS" : "FAIL", "slowest move", most, "ms in", n, "moves");
process.exit(bad ? 1 : 0);
