/* Problemas: mates dando jaque en cada jugada, sacados de partidas reales. Se acepta cualquier jugada que mantenga el mate en las que quedan. */
(function () {
  const { el } = UI; let n = 1, S = null;
  const clave = i => PROBLEMAS[i][1], grupo = k => PROBLEMAS.map((p, i) => i).filter(i => PROBLEMAS[i][0] === k), hecho = i => Datos.d.problemas[clave(i)] === 1;
  App.pantallas.problemas = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Problemas", { acciones: [App.botonAspecto()] });
      c.append(el("p", { class: "intro" }, "Posiciones de partidas de torneo. En todas se gana dando jaque en cada jugada hasta el mate."),
        App.lista([1, 2, 3, 4].map(k => { const g = grupo(k), r = g.filter(hecho).length; return App.fila({ ficha: [7, 4, 6, 5][k - 1], titulo: `Mate en ${k}`, sub: `${r} de ${g.length} resueltos`, marca: r === g.length ? "✓" : "", accion: () => App.ir("problema", { i: g.find(i => !hecho(i)) ?? g[0] }) }); }), "dos"));
    }
  };
  App.pantallas.problema = {
    montar(raiz, { i }) {
      const [k, fen, , partida, torneo] = PROBLEMAS[i], j = new N.Juego(fen + " - - 0 1"), g = grupo(k), { zona, panel } = App.conTablero(raiz, `Mate en ${k} · ${g.indexOf(i) + 1} de ${g.length}`, { volver: "problemas", clase: "leccion", acciones: [App.botonAspecto()] });
      S = { i, k, quedan: k, j, yo: j.turno, limpio: true, hecho: false, ocupado: false };
      S.tab = new Tablero(zona, { ...App.aspectoTablero, girado: j.turno === 8, puedeMover: (x, f) => !S.hecho && !S.ocupado && (f & 8) === S.yo && S.j.turno === S.yo, destinos: x => S.j.destinos(x), verBloqueos: () => Datos.aj.ayuda, alMover: mover,
        alNoPermitido: (de, a) => { if (!S.hecho && !S.ocupado && a != null) decir(motivo(S.j, de, a), "mal"); } });
      S.est = el("div", { class: "estado", role: "status" }); const b = (t, f, c = "") => el("button", { class: "btn " + c, onclick: f }, t);
      S.bP = b("Pista", () => pista(false)); S.bV = b("Ver jugada", () => pista(true));
      const ir = d => () => App.ir("problema", { i: g[(g.indexOf(i) + d + g.length) % g.length] });
      panel.append(el("p", { class: "leccion-texto" }, `Juegan las ${S.yo ? "negras" : "rojas"} y dan mate en ${UI.plural(k, "jugada", "jugadas")}. Cada jugada tiene que ser jaque.`), S.est, el("p", { class: "nota" }, `${partida}. ${torneo}`),
        el("div", { class: "botones" }, S.bP, S.bV, b("Repetir", () => App.ir("problema", { i }))), el("div", { class: "botones" }, b("Anterior", ir(-1)), S.bS = b("Siguiente", ir(1), "prim")));
      S.tab.poner(j.b); S.tab.marcar({ jaque: j.enJaque() ? j.general(j.turno) : null }); decir(hecho(i) ? "Ya lo habías resuelto." : "");
    },
    redibujar() { S.tab.redibujar(); }, desmontar() { S = null; }
  };
  const decir = (t, c = "") => { S.est.className = "estado " + c; S.est.textContent = t; };
  const pon = m => { S.tab.setFlechas(); S.tab.poner(S.j.b, m); S.tab.marcar({ ultima: [m.de, m.a], jaque: m.jaque ? S.j.general(S.j.turno) : null }); };
  async function mover(de, a) {
    const s = S, u = N.nombre(de) + N.nombre(a); s.ocupado = true;
    const r = await MotorCliente.mates({ fen: s.j.fen(), max: s.quedan }); if (S !== s) return;
    const m = s.j.mover(de, a); pon(m);
    if (!r || !(await vale(s, u, r))) {
      if (S !== s) return;
      s.limpio = false; sonar("mal"); decir(m.jaque ? "Es jaque, pero así no llega el mate a tiempo." : "Esa jugada no da jaque.", "mal");
      setTimeout(() => { if (S !== s) return; s.j.deshacer(); s.ocupado = false; s.tab.poner(s.j.b, { de: a, a: de }); s.tab.marcar({ ultima: null, jaque: s.j.enJaque() ? s.j.general(s.j.turno) : null }); }, 1200); return;
    }
    if (S !== s) return; s.quedan--;
    if (!s.j.legales().length) { s.hecho = true; if (s.limpio) { Datos.d.problemas[clave(s.i)] = 1; Datos.guardar(); } sonar("fin"); s.bP.disabled = s.bV.disabled = true; decir(s.limpio ? "¡Mate! Problema resuelto." : "¡Mate! Repítelo sin fallos ni pistas para que cuente.", "bien"); s.bS.focus(); return; }
    sonar("jaque"); decir("¡Bien! Sigue.", "bien");
    const d = await MotorCliente.defender({ fen: s.j.fen(), max: s.quedan }); await new Promise(ok => setTimeout(ok, 500)); if (S !== s || !d) return;
    const q = s.j.mover(N.punto(d.slice(0, 2)), N.punto(d.slice(2))); pon(q); sonar(q.captura ? "captura" : "mover"); s.ocupado = false; decir(q.jaque ? "Te dan jaque al defenderse: responde dando otro." : "Te toca.");
  }
  /* La jugada vale si está entre las del mate más corto o si aún deja mate en las que quedan */
  async function vale(s, u, r) {
    if (r.jugadas.includes(u)) return true; if (r.n >= s.quedan || !s.j.historial[s.j.historial.length - 1].jaque) return false;
    for (const [x, y] of s.j.legales()) { s.j.mover(x, y); const f = s.j.fen(); s.j.deshacer(); if (!(await MotorCliente.mates({ fen: f, max: s.quedan - 1 }))) return false; } return true;
  }
  async function pista(todo) {
    const s = S; if (s.hecho || s.ocupado) return; const r = await MotorCliente.mates({ fen: s.j.fen(), max: s.quedan }); if (S !== s || !r || s.ocupado) return; s.limpio = false;
    const de = N.punto(r.jugadas[0].slice(0, 2)), a = N.punto(r.jugadas[0].slice(2)); todo ? s.tab.setFlechas([{ de, a, color: "azul" }]) : s.tab.setFlechas([], [{ i: de, color: "azul" }]); decir(todo ? App.jugada(s.j.b, de, a) : `Empieza con ${Fichas.info(s.j.b[de]).el.toLowerCase()}.`);
  }
})();
