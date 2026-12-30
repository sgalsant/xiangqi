/* Aprender: las fichas (guía y entrenador), tutorial, quiz y comparación con el ajedrez occidental. */
(function () {
  const { el, modal, barajar, plural } = UI;
  const CODIGOS = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
  const u = s => [N.punto(s.slice(0, 2)), N.punto(s.slice(2))];

  App.pantallas.aprender = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Aprender"), d = Datos.d, sig = LECCIONES.find(l => !d.lecciones.includes(l.id));
      c.append(App.lista([
        App.fila({ ficha: 12, titulo: "Aprende las fichas", sub: "Los 14 caracteres, uno a uno, con trucos y un entrenador", marca: `${CODIGOS.filter(Datos.dominada).length}/14`, accion: () => App.ir("fichas") }),
        App.fila({ ficha: 5, titulo: "Tutorial", sub: sig ? `Siguiente lección: ${sig.titulo}` : "Todas las lecciones hechas", marca: `${d.lecciones.length}/${LECCIONES.length}`, accion: () => App.ir("tutorial") }),
        App.fila({ ficha: 2, titulo: "Quiz", sub: "Comprueba lo que has aprendido", accion: () => App.ir("quiz") }),
        App.fila({ ficha: 4, titulo: "Vengo del ajedrez", sub: "Qué se parece, qué cambia y qué no existe aquí", accion: () => App.ir("comparar") }),
        App.fila({ ficha: 13, titulo: "Problemas", sub: "Mates en 1, 2, 3 y 4 jugadas", accion: () => App.ir("problemas") }),
        App.fila({ ficha: 14, titulo: "Partidas históricas", sub: "Partidas reales de torneo que acaban en mate", accion: () => App.ir("historicas") })], "dos"));
    }
  };

  /* ---------- Las fichas ---------- */
  let guion = "trad";
  App.pantallas.fichas = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Aprende las fichas", { volver: "aprender", acciones: [App.botonAspecto()] }), rejilla = el("div", { class: "fichero" });
      const pintar = () => rejilla.replaceChildren(...Fichas.TIPOS.slice(1).map((x, i) => {
        const t = i + 1, jg = guion === "trad" ? "tradicional" : "simplificado", nivel = p => Math.min(3, Datos.d.dominio[guion + p] || 0);
        const una = p => el("div", { class: "una" }, el("div", { html: Fichas.imagen(p, { juego: jg, estilo: Datos.aj.estilo }) }), el("small", {}, x.pinyin[p >> 3]), el("span", { class: "puntos", role: "img", "aria-label": `${nivel(p)} de 3 aciertos` }, [0, 1, 2].map(k => el("i", { class: k < nivel(p) ? "si" : "" }))));
        return el("article", {}, el("div", { class: "cab" }, el("div", { class: "dib", html: Fichas.imagen(t, { juego: "dibujo", estilo: "color" }) }), el("div", {}, el("h2", {}, x.nombre), el("p", { class: "nota" }, `Letra ${x.letra} · valor ${x.valor}`))),
          el("div", { class: "par" }, una(t), una(t + 8)), el("p", {}, el("b", {}, x.mueve), " " + x.ojo), guion === "trad" ? el("p", { class: "truco" }, x.truco) : null);
      }));
      pintar();
      c.append(el("p", { class: "intro" }, "Solo hay siete fichas. Lo que despista es que casi todas se escriben distinto en rojo y en negro. Mira los trucos y luego entrena."),
        el("div", { class: "fila" }, el("button", { class: "btn prim", onclick: () => App.ir("entrenar") }, "Entrenar"), UI.opciones([["trad", "Tradicionales"], ["simp", "Simplificados"]], guion, v => { guion = v; pintar(); }, "Escritura")),
        rejilla);
    }
  };
  App.pantallas.entrenar = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Entrenar las fichas", { volver: "fichas", clase: "entreno" }), dom = Datos.d.dominio, TOTAL = 12, clave = p => guion + p, jg = guion === "trad" ? "tradicional" : "simplificado";
      let n = 0, bien = 0, anterior = 0; const poner = (...x) => c.replaceChildren(...x.flat()); const ver = p => Fichas.imagen(p, { juego: jg, estilo: Datos.aj.estilo });
      const elegir = () => { const l = CODIGOS.filter(p => p !== anterior), peor = Math.min(...l.map(p => Math.min(3, dom[clave(p)] || 0))), flojas = l.filter(p => (dom[clave(p)] || 0) <= peor); return anterior = barajar(Math.random() < .75 ? flojas : l)[0]; };
      const paso = () => {
        if (n === TOTAL) return fin();
        const p = elegir(), t = p & 7, buscar = n % 3 === 2; n++;
        const otros = barajar([1, 2, 3, 4, 5, 6, 7].filter(x => x !== t)).slice(0, 3), ops = barajar([t, ...otros]), resp = el("div", { class: "respuesta", role: "status" });
        const contestar = (x, b, sel) => {
          const ok = x === t; sel.forEach(e => (e.disabled = true)); b.classList.add(ok ? "bien" : "mal"); sel[ops.indexOf(t)].classList.add("bien"); sonar(ok ? "bien" : "mal");
          dom[clave(p)] = ok ? (dom[clave(p)] || 0) + 1 : 0; if (ok) bien++; Datos.guardar(); const i = Fichas.info(p);
          resp.replaceChildren(el("div", { html: Fichas.imagen(p, { juego: "doble", estilo: Datos.aj.estilo }) }), el("p", {}, el("b", {}, `${ok ? "¡Bien!" : "Es esta:"} ${i.nombre} (${i.pinyin[p >> 3]}). `), i.truco), el("button", { class: "btn prim", onclick: paso }, n === TOTAL ? "Terminar" : "Siguiente"));
          resp.querySelector(".btn").focus();
        };
        const botones = ops.map(x => { const b = el("button", { class: "opcion", "aria-label": buscar ? "Ficha" : null, html: buscar ? Fichas.imagen(x | (p & 8), { juego: jg, estilo: Datos.aj.estilo }).replace(/aria-label="[^"]*"/, 'aria-hidden="true"') : UI.esc(Fichas.TIPOS[x].nombre) }); b.onclick = () => contestar(x, b, botones); return b; });
        poner(el("p", { class: "cuenta" }, `${n} de ${TOTAL}`),
          buscar ? el("h2", {}, `¿Cuál es ${Fichas.info(p).el.toLowerCase()} ${p & 8 ? "negro" : "rojo"}?`) : [el("div", { class: "grande", html: ver(p).replace(/aria-label="[^"]*"/, 'aria-label="Ficha por reconocer"') }), el("h2", {}, "¿Qué ficha es?")],
          el("div", { class: "opciones" + (buscar ? " imagenes" : "") }, botones), resp);
      };
      const fin = () => {
        const total = CODIGOS.filter(p => (dom[clave(p)] || 0) >= 3).length;
        c.replaceChildren(el("h2", {}, `${bien} de ${TOTAL} aciertos`), el("p", {}, `Ya reconoces ${total} de 14 fichas. Una cuenta como reconocida tras tres aciertos seguidos.`),
          el("p", { class: "nota" }, "Con las fichas «Progresivo», las que ya reconoces pierden el dibujo y se quedan solo con el carácter."),
          el("div", { class: "fila centro" }, el("button", { class: "btn", onclick: () => { Datos.ajustar({ juego: "progresivo" }); UI.aviso("Fichas progresivas activadas"); } }, "Usar fichas progresivas"), el("button", { class: "btn prim", onclick: () => App.ir("entrenar") }, "Otra ronda")));
      };
      paso();
    }
  };

  App.pantallas.comparar = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Vengo del ajedrez", { volver: "aprender", clase: "texto" });
      const F = [[1, "Rey", "Un paso recto, nunca en diagonal, y encerrado en el palacio."], [5, "Torre", "Idéntico."], [4, "Caballo", "La misma L, pero no salta: le bloquean la pata."], [3, "Alfil", "Siempre dos puntos en diagonal y sin cruzar el río."], [2, "No tiene equivalente", "Guardaespaldas: un paso en diagonal dentro del palacio."], [6, "No tiene equivalente", "Captura saltando por encima de una ficha."], [7, "Peón", "Captura de frente, no en diagonal. Al cruzar el río se mueve también a los lados."]];
      c.append(el("div", { class: "tabla-comp" }, F.map(([p, eq, t]) => el("div", { class: "fila-comp" }, el("span", { html: Fichas.imagen(p, { juego: "doble", estilo: Datos.aj.estilo }) }), el("div", {}, el("b", {}, Fichas.info(p).nombre), el("small", {}, eq)), el("p", {}, t)))),
        el("h2", {}, "Lo que cambia"), el("ul", {}, ["Las fichas van en los cruces de las líneas.", "Dejar al rival sin jugadas es ganar, no empatar.", "El jaque perpetuo no salva: pierde quien lo da.", "Los generales no pueden quedar cara a cara en una columna vacía."].map(t => el("li", {}, t))),
        el("h2", {}, "Lo que aquí no existe"), el("p", {}, "No hay dama, enroque, captura al paso, salida doble del peón ni coronación. Tampoco ajedrez 960."));
    }
  };

  /* ---------- Tutorial ---------- */
  App.pantallas.tutorial = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Tutorial", { volver: "aprender", acciones: [App.botonAspecto()] }), h = Datos.d.lecciones, sig = LECCIONES.find(l => !h.includes(l.id));
      c.append(App.lista(LECCIONES.map((l, i) => App.fila({ ficha: l.p || null, ico: "楚河", titulo: `${i + 1}. ${l.titulo}`, sub: l.sub, marca: h.includes(l.id) ? "✓" : l === sig ? "Sigue aquí" : "", clase: l === sig ? "sig" : "", accion: () => App.ir("leccion", { id: l.id }) })), "dos"));
    }
  };
  let T = null; const paso = () => T.l.pasos[T.n];
  App.pantallas.leccion = {
    montar(raiz, { id }) {
      const l = LECCIONES.find(x => x.id === id), i = LECCIONES.indexOf(l), { zona, panel } = App.conTablero(raiz, l.titulo, { volver: "tutorial", clase: "leccion", acciones: [App.botonAspecto()] });
      T = { l, i, n: 0, j: null, hecho: false, ocupado: false };
      T.tab = new Tablero(zona, { puedeMover: (k, f) => !T.hecho && !T.ocupado && !(f & 8) && !["ver", "tocar"].includes(paso().tipo) && (!paso().pieza || Fichas.info(f).letra === paso().pieza), destinos: k => T.j.destinos(k), verBloqueos: () => true, alMover: mover, alTocar: tocar,
        alNoPermitido: (de, a) => { if (!T.hecho && paso().tipo !== "ver" && a != null) decir(motivo(T.j, de, a), "mal"); } });
      T.puntos = el("div", { class: "progreso" }); T.texto = el("p", { class: "leccion-texto", "aria-live": "polite" }); T.resp = el("div", { class: "estado", role: "status" });
      const b = (t, f, c = "") => el("button", { class: "btn " + c, onclick: f }, t);
      T.bA = b("Atrás", () => cargar(T.n - 1)); T.bP = b("Pista", pista); T.bR = b("Repetir", () => cargar(T.n)); T.bS = b("Siguiente", seguir, "prim");
      panel.append(T.puntos, T.texto, T.resp, el("div", { class: "botones" }, T.bA, T.bP, T.bR, T.bS)); cargar(0);
    },
    redibujar() { T.tab.redibujar(); }, desmontar() { if (T) clearTimeout(T.t); T = null; }
  };
  const decir = (t, c = "") => { T.resp.className = "estado " + c; T.resp.textContent = t; };
  const ladosJaque = () => (T.j.general(T.j.turno) >= 0 && T.j.enJaque() ? T.j.general(T.j.turno) : null);
  function botones() { const ver = paso().tipo === "ver"; T.bA.disabled = !T.n; T.bP.disabled = ver || T.hecho; T.bR.disabled = ver; T.bS.disabled = !T.hecho; T.bS.textContent = T.n === T.l.pasos.length - 1 ? "Terminar" : "Siguiente"; }
  function cargar(n) {
    clearTimeout(T.t); T.n = Math.max(0, n); const p = paso(); T.j = new N.Juego(p.fen); if (p.negras) T.j.turno = 8;
    T.k = 0; T.hecho = p.tipo === "ver"; T.ocupado = false; T.metas = (p.metas || []).map(N.punto);
    T.puntos.replaceChildren(...T.l.pasos.map((_, k) => el("i", { class: k < T.n ? "si" : k === T.n ? "aqui" : "" }))); T.texto.textContent = p.t; decir("");
    T.tab.ultima = null; T.tab.poner(T.j.b); T.tab.setFlechas((p.flechas || []).map(f => ({ ...f, de: N.punto(f.de), a: N.punto(f.a) })), (p.senales || []).map(s => ({ i: N.punto(s.i), color: s.color })));
    T.tab.setEstrellas(T.metas); T.tab.marcar({ ultima: null, jaque: ladosJaque() }); botones();
  }
  function conseguido() { T.hecho = true; botones(); sonar("bien"); decir(paso().ok || ["¡Muy bien!", "¡Eso es!", "¡Perfecto!"][T.n % 3], "bien"); T.bS.focus(); }
  function tocar(i) {
    if (T.hecho || paso().tipo !== "tocar") return false;
    if (paso().sol.includes(N.nombre(i))) { T.tab.setFlechas([], [{ i, color: "verde" }]); conseguido(); } else { T.tab.setFlechas([], [{ i, color: "rojo" }]); sonar("mal"); decir(paso().mal || "Ese no es. Prueba otra vez.", "mal"); }
    return true;
  }
  function mover(de, a) {
    const p = paso(), j = T.j, uci = N.nombre(de) + N.nombre(a), antes = j.b.slice(); const m = j.mover(de, a);
    const sin = p.cond === "mate" || p.cond === "ahogado" ? !j.legales().length : false;
    const ok = p.tipo === "serie" ? uci === p.sol[T.k] : p.tipo !== "jugada" ? true : p.sol ? p.sol.includes(uci) : p.cond === "legal" || (p.cond === "jaque" ? m.jaque : p.cond === "mate" ? sin && m.jaque : sin && !m.jaque);
    T.tab.setFlechas(); T.tab.poner(j.b, { de, a }); T.tab.marcar({ ultima: [de, a], jaque: m.jaque ? j.general(8) : null });
    if (!ok) {
      T.ocupado = true; sonar("mal"); decir(p.mal || { jaque: "Eso no es jaque. Prueba otra jugada.", mate: "Todavía no es mate. Prueba otra jugada." }[p.cond] || "Esa no es. Prueba otra vez.", "mal");
      T.t = setTimeout(() => { if (!T) return; j.deshacer(); T.ocupado = false; T.tab.poner(antes, { de: a, a: de }); T.tab.marcar({ ultima: null, jaque: ladosJaque() }); }, 1300); return;
    }
    sonar(m.captura ? "captura" : "mover"); T.k++; T.metas = T.metas.filter(x => x !== a); T.tab.setEstrellas(T.metas);
    const quedan = { estrellas: T.metas.length, capturar: j.b.filter(x => x > 9).length, serie: p.tipo === "serie" ? p.sol.length - T.k : 0 }[p.tipo] || 0;
    if (!quedan) return conseguido();
    j.turno = 0; decir({ estrellas: `Quedan ${plural(quedan, "estrella", "estrellas")}`, capturar: `Quedan ${plural(quedan, "ficha", "fichas")}` }[p.tipo] || "Bien, sigue.");
  }
  /* Primera jugada del camino más corto */
  function camino() {
    const p = paso(), fin = g => (p.tipo === "estrellas" ? T.metas.some(x => g.b[x] && !(g.b[x] & 8)) : g.b.filter(x => x > 9).length < T.j.b.filter(x => x > 9).length);
    let nivel = [[T.j.fen(), null]]; const v = new Set();
    for (let d = 0; d < 6; d++) { const o = []; for (const [f, ini] of nivel) { const g = new N.Juego(f); for (const [a, b] of g.legales()) { g.mover(a, b); g.turno = 0; const x = ini || [a, b]; if (fin(g)) return x; const k = g.fen(); if (!v.has(k)) { v.add(k); o.push([k, x]); } g.deshacer(); g.turno = 0; } } nivel = o; }
  }
  function pista() {
    const p = paso(); if (p.tipo === "tocar") { T.tab.setFlechas([], [{ i: N.punto(p.sol[0]), color: "amarillo" }]); return; }
    let x = null;
    if (p.sol) x = u(p.sol[p.tipo === "serie" ? T.k : 0]);
    else if (p.tipo === "jugada") x = T.j.legales().find(([a, b]) => { if (p.pieza && Fichas.info(T.j.b[a]).letra !== p.pieza) return false; const m = T.j.mover(a, b), s = !T.j.legales().length; T.j.deshacer(); return p.cond === "legal" || (p.cond === "jaque" ? m.jaque : p.cond === "mate" ? s && m.jaque : s && !m.jaque); });
    else x = camino();
    if (x) T.tab.setFlechas([{ de: x[0], a: x[1], color: "amarillo" }]);
  }
  async function seguir() {
    if (!T.hecho) return; if (T.n < T.l.pasos.length - 1) return cargar(T.n + 1);
    const { l, i } = T, sig = LECCIONES[i + 1]; if (!Datos.d.lecciones.includes(l.id)) { Datos.d.lecciones.push(l.id); Datos.guardar(); } sonar("fin");
    const r = await modal({ titulo: "Lección terminada", contenido: sig ? `<p>La siguiente es <b>${UI.esc(sig.titulo)}</b>.</p>` : "<p>Era la última. Ya conoces todas las reglas.</p>", botones: [{ texto: "Quiz de esta lección", valor: "quiz" }, sig ? { texto: "Siguiente lección", valor: "sig", clase: "prim" } : { texto: "Jugar una partida", valor: "maquina", clase: "prim" }] });
    if (r === "quiz") App.ir("preguntas", { tema: l.id }); else if (r === "sig") App.ir("leccion", { id: sig.id }); else App.ir(r || "tutorial");
  }

  /* ---------- Quiz ---------- */
  App.pantallas.quiz = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Quiz", { volver: "aprender" }), q = Datos.d.quiz, sub = k => (q[k] ? `Mejor resultado: ${q[k][0]} de ${q[k][1]}` : "Sin hacer");
      c.append(App.lista([App.fila({ ficha: 9, titulo: "Repaso general", sub: q.general ? sub("general") : "10 preguntas mezcladas", clase: "sig", accion: () => App.ir("preguntas", { tema: "general" }) }),
        ...LECCIONES.map(l => App.fila({ ficha: l.p || null, ico: "楚河", titulo: l.titulo, sub: sub(l.id), marca: q[l.id] && q[l.id][0] === q[l.id][1] ? "✓" : "", accion: () => App.ir("preguntas", { tema: l.id }) }))], "dos"));
    }
  };
  App.pantallas.preguntas = {
    montar(raiz, { tema }) {
      const lista = tema === "general" ? barajar(PREGUNTAS).slice(0, 10) : barajar(PREGUNTAS.filter(p => p.l === tema)), { zona, panel } = App.conTablero(raiz, "Quiz", { volver: "quiz", sinConsulta: true, clase: "leccion", acciones: [App.botonAspecto()] });
      let n = 0, bien = 0, abierta = false; const texto = el("p", { class: "leccion-texto" }), ops = el("div", { class: "opciones" }), resp = el("div", { class: "estado", role: "status" }), cuenta = el("p", { class: "cuenta" });
      const tab = this.tab = new Tablero(zona, { alTocar: i => { const p = lista[n]; if (abierta && p.toca) contestar(p.toca.includes(N.nombre(i)), i); return true; } });
      const bS = el("button", { class: "btn prim", onclick: () => { n++; n < lista.length ? poner() : fin(); } }, "Siguiente"); panel.append(cuenta, texto, ops, resp, el("div", { class: "botones" }, bS));
      const poner = () => {
        const p = lista[n]; abierta = true; bS.disabled = true; cuenta.textContent = `Pregunta ${n + 1} de ${lista.length}`; texto.textContent = p.t; resp.textContent = ""; resp.className = "estado"; tab.setFlechas(); tab.poner(N.leerFen(p.fen).b);
        const l = p.op ? barajar(p.op.map((t, i) => [t, !i])) : p.toca ? [] : [["Verdadero", p.vf], ["Falso", !p.vf]];
        ops.replaceChildren(...l.map(([t, ok]) => el("button", { class: "opcion", "data-ok": ok ? "1" : null, onclick: ev => contestar(ok, null, ev.currentTarget) }, t)));
      };
      const contestar = (ok, i, b) => {
        const p = lista[n]; abierta = false; if (ok) bien++; sonar(ok ? "bien" : "mal"); ops.querySelectorAll("button").forEach(x => { x.disabled = true; if (x.dataset.ok) x.classList.add("bien"); }); if (b && !ok) b.classList.add("mal");
        if (p.toca) tab.setFlechas([], [...p.toca.map(x => ({ i: N.punto(x), color: "verde" })), ...(ok ? [] : [{ i, color: "rojo" }])]);
        resp.className = "estado " + (ok ? "bien" : "mal"); resp.textContent = (ok ? "¡Correcto! " : "No es así. ") + p.ex; bS.disabled = false; bS.textContent = n === lista.length - 1 ? "Terminar" : "Siguiente"; bS.focus();
      };
      const fin = () => {
        const q = Datos.d.quiz, a = q[tema]; if (!a || bien / lista.length >= a[0] / a[1]) { q[tema] = [bien, lista.length]; Datos.guardar(); } sonar("fin");
        modal({ titulo: `${bien} de ${lista.length}`, contenido: `<p>${bien === lista.length ? "Todas bien." : "Repasa la lección y vuelve a intentarlo."}</p>`, botones: [{ texto: "Volver al quiz", valor: "quiz" }, { texto: "Otra vez", valor: "otra", clase: "prim" }] }).then(r => App.ir(r === "otra" ? "preguntas" : "quiz", { tema }));
      };
      poner();
    },
    redibujar() { this.tab.redibujar(); }
  };
})();
