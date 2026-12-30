const { N } = require("../app/js/nucleo.js"); const { fabricaMotor } = require("../app/js/motor.js"); const M = fabricaMotor(N);
console.log("inicial", M.pensar({ fen: N.INICIAL, ms: 2500 }));
// Mate de dos carros y ahogado = victoria
console.log(M.pensar({ fen: "4k4/9/9/9/9/9/9/R8/1R7/3K5 w", ms: 800 }), M.mates({ fen: "4k4/R8/9/9/9/9/9/9/1R7/3K5 w", max: 2 }));
// Torneo: cada nivel contra el anterior
const niv = [{ prof: 1, margen: 160 }, { prof: 2, margen: 120 }, { prof: 3, margen: 50 }, { ms: 250, prof: 6 }, { ms: 800 }];
function partida(a, b) { const j = new N.Juego(), l = []; for (let i = 0; i < 240; i++) { const f = j.final(); if (f) return f; const r = M.elegir({ fen: N.INICIAL, jugadas: l, nivel: niv[i % 2 ? b : a] }); const d = N.punto(r.jugada.slice(0, 2)), h = N.punto(r.jugada.slice(2)); if (!j.destinos(d).includes(h)) throw Error("ilegal " + r.jugada); l.push(r.jugada); j.mover(d, h); } return { gana: null, causa: "larga" }; }
for (let n = 1; n < 5; n++) { let alto = 0, bajo = 0, t = 0; const c = {}; const G = +process.argv[2] || 4; for (let g = 0; g < G; g++) { const f = g % 2 ? partida(n - 1, n) : partida(n, n - 1); c[f.causa] = (c[f.causa] || 0) + 1; if (f.gana == null) t++; else if ((f.gana === 0) === (g % 2 === 0)) alto++; else bajo++; } console.log(`nivel ${n + 1} contra ${n}: ${alto} gana, ${t} tablas, ${bajo} pierde`, c); }
