/* Comprueba las reglas: cuenta todas las posiciones a N jugadas y las compara con los recuentos publicados para el xiangqi. */
const { N } = require("../app/js/nucleo.js");
function perft(j, d) { const l = j.legales(); if (d === 1) return l.length; let n = 0; for (const [a, b] of l) { j.mover(a, b); n += perft(j, d - 1); j.deshacer(); } return n; }
const casos = [[N.INICIAL, [44, 1920, 79666, 3290240]],
  ["r1ba1a3/4kn3/2n1b4/pNp1p1p1p/4c4/6P2/P1P2R2P/1CcC5/9/2BAKAB2 w", [38, 1128, 43929]],
  ["1cbak4/9/n2a5/2p1p3p/5cp2/2n2N3/6PCP/3AB4/2C6/3A1K1N1 w", [7, 281, 8620]]];
let mal = 0;
for (const [fen, esperado] of casos) { const j = new N.Juego(fen); esperado.forEach((e, i) => { const n = perft(j, i + 1); if (n !== e) mal++; console.log(i + 1, n, n === e ? "bien" : "MAL, se esperaba " + e); }); }
const j = new N.Juego(); const w = []; for (const m of ["h2e2", "h9g7", "h0g2", "i9h9", "i0h0", "b9c7"]) { const [a, b] = [N.punto(m.slice(0, 2)), N.punto(m.slice(2))]; w.push(N.wxf(j.b, a, b) + " " + N.china(j.b, a, b)); j.mover(a, b); }
console.log(w.join(" · "));
process.exit(mal ? 1 : 0);
