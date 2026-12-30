/* Partidas: entre dos personas (con o sin reloj) y contra la máquina. */
(function () {
  const { el, modal, confirmar, aviso } = UI;
  const CAUSAS = { mate: "por jaque mate", ahogado: "porque el rival no puede mover", perpetuo: "por jaque perpetuo del rival", rendicion: "por rendición", tiempo: "por tiempo",
    repeticion: "por repetición", material: "porque nadie puede cruzar el río", limite: "por 30 jugadas por bando sin capturas", acuerdo: "de mutuo acuerdo" };
  App.textoFinal = f => (f ? (f.gana == null ? "Tablas" : f.gana ? "Ganan las negras" : "Ganan las rojas") + " " + CAUSAS[f.causa] : "Sin terminar");
  /* «margen»: cuánto puede perder, en centésimas de soldado, respecto a la mejor jugada que ve */
  const NIVELES = App.NIVELES = [
    { nombre: "Iniciación", sub: "Solo mira su próxima jugada", prof: 1, margen: 160 }, { nombre: "Fácil", sub: "Deja escapar oportunidades", prof: 2, margen: 120 },
    { nombre: "Medio", sub: "Castiga los descuidos", prof: 3, margen: 50 }, { nombre: "Difícil", sub: "Calcula varias jugadas", ms: 250, prof: 6 }, { nombre: "Experto", sub: "Todo lo que da de sí el motor", ms: 1500 }];
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ultima = { min: 10, inc: 5, lado: 0 };

  App.pantallas.nueva = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Partida para dos", { acciones: [App.botonAspecto()] }), RIT = [[0, 0, "Sin reloj"], [5, 0, "5 min"], [5, 3, "5 + 3"], [10, 0, "10 min"], [10, 5, "10 + 5"], [15, 10, "15 + 10"], [30, 0, "30 min"]];
      c.append(el("p", { class: "intro" }, "Elige el tiempo y empieza. El segundo número son los segundos que se suman en cada jugada."),
        el("div", { class: "ritmos" }, RIT.map(([min, inc, t]) => el("button", { class: "ritmo", onclick: () => App.ir("partida", { p: { id: id(), tipo: "dos", jugadas: [], tiempo: min ? [min * 6e4, min * 6e4] : null, inc: inc * 1000, inicio: new Date().toISOString() } }) }, t))),
        el("p", { class: "nota" }, "¿Os sentáis cara a cara con la pantalla tumbada? En «Aspecto» puedes girar las negras hacia su lado."));
    }
  };
  App.pantallas.maquina = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Contra la máquina", { acciones: [App.botonAspecto()] });
      c.append(el("div", { class: "fila" }, el("b", {}, "Juegas con"), UI.opciones([[0, "Rojas (empiezan)"], [8, "Negras"], ["azar", "Al azar"]], ultima.lado, v => (ultima.lado = v), "Bando")),
        App.lista(NIVELES.map((n, i) => App.fila({ ficha: [7, 2, 4, 6, 5][i], titulo: `${i + 1}. ${n.nombre}`, sub: n.sub, accion: () => App.ir("partida", { p: { id: id(), tipo: "maquina", nivel: i, lado: ultima.lado === "azar" ? (Math.random() < .5 ? 0 : 8) : ultima.lado, jugadas: [], tiempo: null, inc: 0, inicio: new Date().toISOString() } }) }))));
    }
  };

  let G = null;
  App.pantallas.partida = {
    montar(raiz, { p, volver }) {
      const maq = p.tipo === "maquina", titulo = maq ? `Contra la máquina · ${NIVELES[p.nivel].nombre}` : "Partida para dos";
      const { zona, panel } = App.conTablero(raiz, titulo, { volver: volver || "inicio", clase: "partida", acciones: [App.botonAspecto(), el("button", { class: "btn peq", onclick: () => { G.tab.girar(); lados(); } }, "Girar")] });
      G = { p, maq, j: new N.Juego(), pensando: false, vivo: {}, tic: null, t0: null };
      for (const u of p.jugadas) G.j.mover(N.punto(u.slice(0, 2)), N.punto(u.slice(2)));
      G.tab = new Tablero(zona, { ...App.aspectoTablero, girado: maq && p.lado === 8,
        puedeMover: (i, f) => !p.final && !G.pensando && (f & 8) === G.j.turno && (!maq || G.j.turno === p.lado), destinos: i => G.j.destinos(i), verBloqueos: () => Datos.aj.ayuda,
        alMover: jugar, alSeleccionar: i => { if (Datos.aj.ayuda && i != null) G.info.replaceChildren(App.tarjetaFicha(G.j.b[i])); },
        alNoPermitido: (de, a) => { if (p.final || G.pensando) return; if (a == null && Datos.aj.ayuda) G.info.replaceChildren(App.tarjetaFicha(G.j.b[de])); if (a == null && maq && (G.j.b[de] & 8) !== p.lado) return; decir(motivo(G.j, de, a), "mal"); } });
      const lado = n => { const r = el("span", { class: "reloj" }); return Object.assign(el("div", { class: "bando " + (n ? "negras" : "rojas") }, el("span", { class: "cara", html: Fichas.imagen(n ? 9 : 1, { juego: "dibujo", estilo: "color" }) }), el("b", {}, (n ? "Negras" : "Rojas") + (maq ? (n === p.lado ? " · tú" : " · máquina") : "")), el("span", { class: "comidas" }), r), { r }); };
      G.lado = { 0: lado(0), 8: lado(8) }; G.est = el("div", { class: "estado", role: "status" }); G.lista = el("div", { class: "jugadas" }); G.info = el("div", { class: "ayuda-ficha" }, App.tarjetaFicha(0));
      G.info.hidden = !Datos.aj.ayuda;
      G.bAyuda = el("button", { class: "btn peq", "aria-pressed": String(!!Datos.aj.ayuda), onclick: () => { Datos.ajustar({ ayuda: !Datos.aj.ayuda }); G.bAyuda.setAttribute("aria-pressed", String(Datos.aj.ayuda)); G.info.hidden = !Datos.aj.ayuda; } }, "Ayuda con las fichas");
      G.barra = new Barra(zona); const bVal = G.barra.boton("valorarPartida", valorar);
      G.botones = el("div", { class: "botones" }); G.arriba = el("div", { class: "hueco" }); G.abajo = el("div", { class: "hueco" });
      panel.append(G.arriba, G.est, G.info, G.lista, el("div", { class: "botones interruptores" }, G.bAyuda, bVal), G.botones, G.abajo);
      G.tab.poner(G.j.b); lados(); refrescar();
      if (p.tiempo) G.tic = setInterval(tictac, 200);
      if (p.jugadas.length || !p.tiempo) arrancarReloj();
      turnoMaquina();
    },
    redibujar() { G.tab.redibujar(); refrescar(); },
    desmontar() { if (!G) return; consumir(); clearInterval(G.tic); guardar(); if (G.pensando) MotorCliente.cancelar(); G.vivo = null; G = null; }
  };
  const guardar = () => { if (G.p.jugadas.length) { G.p.modificado = new Date().toISOString(); Datos.partida(G.p); } };
  function lados() { const abajo = G.tab.girado ? 8 : 0; G.abajo.replaceChildren(G.lado[abajo]); G.arriba.replaceChildren(G.lado[abajo ^ 8]); }
  function decir(t, clase = "") { G.est.className = "estado " + clase; G.est.textContent = t; clearTimeout(G.tEst); if (clase === "mal") { sonar("mal"); G.tEst = setTimeout(() => G && estado(), 3500); } }
  function estado() {
    const { j, p } = G;
    if (p.final) return decir(App.textoFinal(p.final), "fin");
    const quien = j.turno ? "negras" : "rojas", rep = j.repeticion();
    let t = G.pensando ? "La máquina piensa…" : G.maq ? "Te toca" : `Juegan las ${quien}`;
    if (j.enJaque()) t = `¡Jaque! ${t}`;
    if (rep.veces === 2) t += rep.jaqueDe != null ? ` · Atención: otro jaque repitiendo y pierden las ${rep.jaqueDe ? "negras" : "rojas"}` : " · Posición repetida: a la tercera son tablas";
    decir(t, j.enJaque() ? "jaque" : "");
  }
  /* Mientras piensa la máquina no se valora: los dos cálculos se estorbarían */
  function valorar() { if (!G.pensando) G.barra.valorar({ jugadas: G.p.jugadas, final: G.p.final }); }
  function refrescar() {
    const { j, p } = G, u = j.historial[j.historial.length - 1];
    G.tab.marcar({ ultima: u ? [u.de, u.a] : null, jaque: j.enJaque() ? j.general(j.turno) : null });
    for (const l of [0, 8]) { G.lado[l].classList.toggle("activo", !p.final && j.turno === l); G.lado[l].querySelector(".comidas").innerHTML = j.historial.filter(x => x.captura && (x.ficha & 8) === l).map(x => Fichas.imagen(x.captura, Datos.aj)).join(""); }
    App.listaJugadas(G.lista, N.INICIAL, p.jugadas, p.jugadas.length, null); relojes(); estado(); if (!G.maq || G.p.final || j.turno === p.lado) valorar();
    const b = (t, f, c = "", dis) => el("button", { class: "btn peq " + c, onclick: f, disabled: dis }, t);
    G.botones.replaceChildren(...(p.final
      ? [b("Repasar", () => App.ir("visor", { titulo: "Repaso", jugadas: p.jugadas, final: p.final }), "prim"), b("Otra partida", () => App.ir(G.maq ? "maquina" : "nueva"))]
      : [b("Deshacer", deshacer, "", !p.jugadas.length || G.pensando), G.maq ? b("Pista", pista, "", G.pensando) : b("Tablas", tablas), b("Rendirse", rendirse, "peligro", !p.jugadas.length)]));
  }
  function jugar(de, a) {
    const { j, p } = G, m = j.mover(de, a); consumir(true);
    p.jugadas.push(N.nombre(de) + N.nombre(a)); G.tab.setFlechas(); G.tab.poner(j.b, { de, a });
    const f = j.final();
    if (f) return terminar(f);
    sonar(m.jaque ? "jaque" : m.captura ? "captura" : "mover"); arrancarReloj(); guardar(); refrescar(); turnoMaquina();
  }
  async function turnoMaquina() {
    const { j, p } = G, vivo = G.vivo; if (!G.maq || p.final || j.turno === p.lado) return;
    G.pensando = true; refrescar(); const t = Date.now(), n = NIVELES[p.nivel];
    const r = n.margen || n.prof ? await MotorCliente.elegir({ fen: N.INICIAL, jugadas: p.jugadas, nivel: n }) : await Analista.pensar({ jugadas: p.jugadas, ms: n.ms });
    await new Promise(ok => setTimeout(ok, Math.max(0, 600 - (Date.now() - t))));
    if (!G || G.vivo !== vivo) return;
    G.pensando = false; if (p.final) return;
    if (!r) { aviso("El motor no responde. Vuelve a entrar en la partida."); refrescar(); return; }
    jugar(N.punto(r.jugada.slice(0, 2)), N.punto(r.jugada.slice(2)));
  }
  async function pista() {
    const vivo = G.vivo, n = G.p.jugadas.length; decir("Buscando una buena jugada…");
    const r = await Analista.pensar({ jugadas: G.p.jugadas, ms: 900 }); if (!G || G.vivo !== vivo || G.p.jugadas.length !== n || !r) return;
    const de = N.punto(r.jugada.slice(0, 2)), a = N.punto(r.jugada.slice(2)), f = Fichas.info(G.j.b[de]);
    G.tab.setFlechas([{ de, a, color: "azul" }]); decir(`Prueba con ${f.el.toLowerCase()}: ${App.jugada(G.j.b, de, a)}`);
  }
  async function deshacer() {
    const { j, p } = G; if (!G.maq && !(await confirmar("Deshacer", `¿Aceptan las ${j.turno ? "negras" : "rojas"} que se deshaga la última jugada?`, "Aceptar", "Rechazar"))) return;
    if (!G || G.p !== p || !p.jugadas.length) return; consumir();
    let n = G.maq ? (j.turno === p.lado ? 2 : 1) : 1; while (n-- && p.jugadas.length) { j.deshacer(); p.jugadas.pop(); }
    G.tab.setFlechas(); G.tab.poner(j.b); arrancarReloj(); guardar(); refrescar(); turnoMaquina();
  }
  async function tablas() { const j = G.j, p = G.p; if (await confirmar("Tablas", `Las ${j.turno ? "negras" : "rojas"} ofrecen tablas. ¿Las acepta el rival?`, "Aceptar", "Rechazar") && G && G.p === p && !p.final) terminar({ gana: null, causa: "acuerdo" }); }
  async function rendirse() { const p = G.p, l = G.maq ? p.lado : G.j.turno; if (await confirmar("Rendirse", G.maq ? "¿Quieres rendirte?" : `¿Se rinden las ${l ? "negras" : "rojas"}?`, "Rendirse", "Seguir jugando") && G && G.p === p && !p.final) terminar({ gana: l ^ 8, causa: "rendicion" }); }
  function terminar(f) {
    const p = G.p; consumir(); G.t0 = null; p.final = f; G.pensando = false; guardar(); refrescar(); sonar(f.causa === "tiempo" ? "tiempo" : "fin");
    const yo = G.maq && f.gana != null ? (f.gana === p.lado ? "Has ganado" : "Ha ganado la máquina") : f.gana == null ? "Tablas" : f.gana ? "Ganan las negras" : "Ganan las rojas";
    modal({ titulo: yo, contenido: `<p>${UI.esc(App.textoFinal(f))}.</p>`, botones: [{ texto: "Ver el tablero", valor: null }, { texto: "Repasar la partida", valor: true, clase: "prim" }] }).then(v => { if (v && G && G.p === p) App.ir("visor", { titulo: "Repaso", jugadas: p.jugadas, final: f }); });
  }
  /* ---------- Reloj ---------- */
  function arrancarReloj() { if (G.p.tiempo && !G.p.final) G.t0 = Date.now(); }
  /* Descuenta lo gastado. «movio»: acaba de jugar el bando contrario al que ahora tiene el turno */
  function consumir(movio) {
    const { p, j } = G; if (!p.tiempo || !G.t0) return;
    const k = (movio ? j.turno ^ 8 : j.turno) >> 3; p.tiempo[k] = Math.max(0, p.tiempo[k] - (Date.now() - G.t0)) + (movio ? p.inc : 0); G.t0 = movio ? null : Date.now();
  }
  function relojes() { const { p, j } = G; for (const l of [0, 8]) { const r = G.lado[l].r; if (!p.tiempo) { r.hidden = true; continue; } const t = p.tiempo[l >> 3] - (G.t0 && j.turno === l ? Date.now() - G.t0 : 0); r.textContent = UI.reloj(t); r.classList.toggle("poco", t < 30000); } }
  function tictac() { const { p, j } = G; if (p.final || !G.t0) return; relojes(); if (p.tiempo[j.turno >> 3] - (Date.now() - G.t0) <= 0) { if (UI.cerrarModal) UI.cerrarModal(); terminar({ gana: j.turno ^ 8, causa: "tiempo" }); } }
})();
