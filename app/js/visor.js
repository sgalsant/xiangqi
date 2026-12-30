/* Repaso de partidas, partidas históricas y lista de lo guardado. */
(function () {
  const { el } = UI; let V = null;
  App.pantallas.visor = {
    /* { titulo, sub, jugadas, final, volver, k } */
    montar(raiz, p) {
      const { zona, panel } = App.conTablero(raiz, p.titulo, { volver: p.volver || "guardadas", clase: "leccion visor", acciones: [App.botonAspecto(), el("button", { class: "btn peq", onclick: () => V.tab.girar() }, "Girar")] });
      const j = new N.Juego(), pos = [{ b: j.b.slice(), jaque: null }]; for (const u of p.jugadas) { const m = j.mover(N.punto(u.slice(0, 2)), N.punto(u.slice(2))); pos.push({ b: j.b.slice(), m, jaque: m.jaque ? j.general(j.turno) : null }); }
      V = { p, pos, k: 0, final: p.final || j.final() }; V.tab = new Tablero(zona, App.aspectoTablero); V.barra = new Barra(zona);
      const bVal = V.barra.boton("valorarRepaso", () => valorar());
      V.est = el("div", { class: "estado", role: "status" }); V.lista = el("div", { class: "jugadas" });
      const b = (t, n, f) => el("button", { class: "btn", "aria-label": n, onclick: () => { parar(); f(); } }, t);
      V.bAuto = el("button", { class: "btn prim", onclick: auto }, "Reproducir"); V.bAn = el("button", { class: "btn", "aria-pressed": "false", onclick: () => { V.an = !V.an; V.bAn.setAttribute("aria-pressed", String(V.an)); analizar(); } }, "Mejor jugada");
      panel.append(p.sub ? el("p", { class: "leccion-texto" }, p.sub) : "", V.est, el("div", { class: "botones nav" }, b("|◀", "Al principio", () => ir(0)), b("◀", "Atrás", () => ir(V.k - 1)), b("▶", "Adelante", () => ir(V.k + 1)), b("▶|", "Al final", () => ir(pos.length - 1))),
        el("div", { class: "botones" }, V.bAuto, V.bAn, bVal), V.lista, el("div", { class: "botones" }, el("button", { class: "btn peq", onclick: () => App.ir("explicacion", { fen: N.escribirFen(V.pos[V.k].b, V.k % 2 ? 8 : 0) }) }, "Explicar desde aquí"), el("button", { class: "btn peq", onclick: copiar }, "Copiar jugadas")));
      ir(p.k || 0);
    },
    redibujar() { V.tab.redibujar(); ir(V.k); }, desmontar() { parar(); V = null; }
  };
  const valorar = () => V.barra.valorar({ jugadas: V.p.jugadas.slice(0, V.k), final: V.k === V.pos.length - 1 ? V.final : null });
  function ir(k) {
    k = Math.max(0, Math.min(V.pos.length - 1, k)); const x = V.pos[k], uno = k === V.k + 1; V.k = k; V.tab.setFlechas(); V.tab.poner(x.b, uno && x.m ? { de: x.m.de, a: x.m.a } : {}); V.tab.marcar({ ultima: x.m ? [x.m.de, x.m.a] : null, jaque: x.jaque });
    if (uno && x.m) sonar(x.m.jaque ? "jaque" : x.m.captura ? "captura" : "mover"); App.listaJugadas(V.lista, N.INICIAL, V.p.jugadas, k, i => { parar(); ir(i); });
    V.est.className = "estado"; V.est.textContent = k === V.pos.length - 1 ? App.textoFinal(V.final) : k ? `Jugada ${k} de ${V.pos.length - 1}` : "Posición inicial"; if (V.an) analizar(); valorar();
  }
  const parar = () => { if (V && V.auto) { clearInterval(V.auto); V.auto = null; V.bAuto.textContent = "Reproducir"; } };
  function auto() { if (V.auto) return parar(); if (V.k === V.pos.length - 1) ir(0); V.bAuto.textContent = "Parar"; V.auto = setInterval(() => { if (V.k >= V.pos.length - 1) return parar(); ir(V.k + 1); }, 1400); }
  async function analizar() {
    if (!V.an) return V.tab.setFlechas(); const v = V, k = V.k, t = k % 2 ? 8 : 0; if (k === V.pos.length - 1 && V.final && ["mate", "ahogado"].includes(V.final.causa)) return;
    v.pide = k; await new Promise(ok => setTimeout(ok, 250)); if (V !== v || v.k !== k || v.pide !== k) return;
    const r = await Analista.pensar({ jugadas: V.p.jugadas.slice(0, k), ms: 700 }); if (V !== v || v.k !== k || !v.an || !r) return;
    const de = N.punto(r.jugada.slice(0, 2)), a = N.punto(r.jugada.slice(2)); v.tab.setFlechas([{ de, a, color: "azul" }]); v.est.textContent = `${Analista.texto(r, t)} · mejor: ${App.jugada(v.pos[k].b, de, a)}`;
  }
  function copiar() { const j = new N.Juego(); UI.copiar(V.p.titulo + "\n" + V.p.jugadas.map((u, i) => { const d = N.punto(u.slice(0, 2)), a = N.punto(u.slice(2)), t = App.jugada(j.b, d, a); j.mover(d, a); return (i % 2 ? " " : (i ? "\n" : "") + (i / 2 + 1) + ". ") + t; }).join("") + "\n" + App.textoFinal(V.final), "Jugadas copiadas"); }

  App.pantallas.historicas = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Partidas históricas");
      c.append(el("p", { class: "intro" }, "Partidas reales de torneos de 1978 a 2005 que se jugaron hasta el mate en el tablero, para que se entienda el final. Los nombres aparecen como en la base de datos original."),
        App.lista(HISTORICAS.map(([a, t, r, n, j]) => { const l = j.split(" "), gana = l.length % 2 ? r : n; return App.fila({ ficha: l.length % 2 ? 1 : 9, titulo: `${r} – ${n}`, sub: `${t}, ${a} · ${Math.ceil(l.length / 2)} jugadas · gana ${gana}`, accion: () => App.ir("visor", { titulo: `${r} – ${n}`, sub: `${t}, ${a}. Rojas: ${r}. Negras: ${n}.`, jugadas: l, volver: "historicas" }) }); }), "dos"));
    }
  };
  App.pantallas.guardadas = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Partidas guardadas"), d = Datos.d;
      const borrar = (l, x) => el("button", { class: "borrar", "aria-label": "Borrar", onclick: async () => { if (!(await UI.confirmar("Borrar", "¿Borrar esta partida? No se puede recuperar.", "Borrar", "Cancelar"))) return; l.splice(l.indexOf(x), 1); Datos.guardar(); App.ir("guardadas"); } }, "×");
      const con = (f, b) => el("div", { class: "con-borrar" }, f, b), nom = p => (p.tipo === "maquina" ? `Contra la máquina · ${App.NIVELES[p.nivel].nombre}` : "Partida para dos");
      const pau = d.partidas.filter(p => !p.final), fin = d.partidas.filter(p => p.final), sec = (t, l) => (l.length ? [el("h2", {}, t), App.lista(l, "dos")] : []);
      c.append(...sec("Sin terminar", pau.map(p => con(App.fila({ ficha: 6, titulo: nom(p), sub: `${UI.fecha(p.modificado)} · ${UI.plural(p.jugadas.length, "jugada", "jugadas")}`, marca: "Continuar", accion: () => App.ir("partida", { p, volver: "guardadas" }) }), borrar(d.partidas, p)))),
        ...sec("Terminadas", fin.map(p => con(App.fila({ ficha: p.final.gana === 8 ? 9 : 1, titulo: App.textoFinal(p.final), sub: `${nom(p)} · ${UI.fecha(p.modificado)}`, accion: () => App.ir("visor", { titulo: nom(p), sub: UI.fecha(p.inicio), jugadas: p.jugadas, final: p.final }) }), borrar(d.partidas, p)))),
        ...sec("Explicaciones", d.explicaciones.map(x => con(App.fila({ ficha: 3, titulo: x.titulo, sub: UI.plural(x.pasos.length, "paso", "pasos"), accion: () => App.ir("explicacion", { guardada: x }) }), borrar(d.explicaciones, x)))));
      if (!c.children.length) c.append(el("p", { class: "intro" }, "Aquí aparecerán tus partidas y explicaciones. Se guardan solas en este navegador."), el("button", { class: "btn prim", onclick: () => App.ir("maquina") }, "Jugar contra la máquina"));
    }
  };
})();
