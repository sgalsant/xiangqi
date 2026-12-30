/* Tablero de explicación: colocar, mover y quitar fichas, dibujar flechas y marcas, y guardar los pasos. */
(function () {
  const { el, aviso } = UI, MAX = [0, 1, 2, 2, 2, 2, 2, 5]; let X = null;
  App.pantallas.explicacion = {
    montar(raiz, { fen, guardada } = {}) {
      const { zona, panel } = App.conTablero(raiz, guardada ? guardada.titulo : "Explicación", { volver: guardada ? "guardadas" : "inicio", clase: "leccion explica", acciones: [App.botonAspecto(), el("button", { class: "btn peq", onclick: () => X.tab.girar() }, "Girar")] });
      const p0 = fen || N.INICIAL; X = { g: guardada, pasos: guardada ? JSON.parse(JSON.stringify(guardada.pasos)) : [{ fen: p0, flechas: [], senales: [] }], k: 0, modo: "mover", mano: 0, color: "verde", ini: null, reglas: true };
      X.tab = new Tablero(zona, { ...App.aspectoTablero, puedeMover: () => X.modo === "mover", destinos: i => [...Array(90).keys()].filter(a => a !== i && (X.reglas ? N.destinosBrutos(X.b, i).includes(a) && legal(i, a) : true)), verBloqueos: () => true, alMover: (de, a) => { const b = X.b.slice(), f = b[de]; b[a] = f; b[de] = 0; nuevo(b, f & 8 ? 0 : 8, { de, a }); sonar("mover"); }, alTocar: tocar,
        alNoPermitido: (de, a) => { if (X.modo === "mover" && a != null && X.b[de]) { const j = new N.Juego(N.escribirFen(X.b, X.b[de] & 8)); X.est.textContent = motivo(j, de, a); } } });
      X.barra = new Barra(zona); const bVal = X.barra.boton("valorarRepaso", () => valorar());
      X.est = el("div", { class: "estado", role: "status" }); X.pal = el("div", { class: "paleta" }); X.col = el("div", {});
      X.modos = el("div", { class: "chips" }); X.cuenta = el("span", { class: "cuenta" });
      const b = (t, f, c = "", n) => el("button", { class: "btn peq " + c, "aria-label": n, onclick: f }, t);
      panel.append(X.modos, X.pal, X.est, el("div", { class: "botones nav" }, b("◀", () => ver(X.k - 1), "", "Paso anterior"), X.cuenta, b("▶", () => ver(X.k + 1), "", "Paso siguiente")),
        el("div", { class: "botones" }, b("Mejor jugada", mejor), bVal, X.bReglas = b("", () => { X.reglas = !X.reglas; pintar(); }), b("Tablero vacío", () => nuevo(new Int8Array(90), 0)), b("Posición inicial", () => nuevo(N.leerFen(N.INICIAL).b, 0)), b("Guardar", guardar, "prim")));
      ver(0);
    },
    redibujar() { X.tab.redibujar(); pintar(); }, desmontar() { X = null; }
  };
  const legal = (i, a) => new N.Juego(N.escribirFen(X.b, X.b[i] & 8)).legal(i, a), aFl = l => l.map(f => ({ de: f.de, a: f.a, color: f.color }));
  function ver(k) { X.k = Math.max(0, Math.min(X.pasos.length - 1, k)); const p = X.pasos[X.k], r = N.leerFen(p.fen); X.b = r.b; X.turno = r.turno; X.tab.poner(X.b); X.tab.marcar({ ultima: p.ultima || null, jaque: null }); X.tab.setFlechas(aFl(p.flechas), p.senales); X.est.textContent = ""; pintar(); }
  /* Un cambio crea un paso nuevo y descarta los que hubiera después */
  function nuevo(b, turno, m) { X.pasos.length = X.k + 1; X.pasos.push({ fen: N.escribirFen(b, turno), flechas: [], senales: [], ultima: m ? [m.de, m.a] : null }); X.k++; X.b = Int8Array.from(b); X.turno = turno; X.tab.poner(b, m || {}); X.tab.marcar({ ultima: m ? [m.de, m.a] : null }); X.tab.setFlechas(); X.est.textContent = ""; pintar(); }
  /* Colocar varias fichas seguidas no llena la lista de pasos */
  function editar(b) { const p = X.pasos[X.k]; if (p.ultima || p.flechas.length || p.senales.length || X.k === 0 || X.k < X.pasos.length - 1) return nuevo(b, X.turno); p.fen = N.escribirFen(b, X.turno); X.b = Int8Array.from(b); X.tab.poner(b); pintar(); }
  function cabe(p, i) {
    const t = p & 7, n = p >> 3, f = N.fila(i), c = N.col(i);
    if (X.b.filter(x => x === p).length >= MAX[t]) return `No caben más: ${UI.plural(MAX[t], "ficha", "fichas")} de este tipo por bando`;
    if (t === 1 && !N.palacio(f, c, n)) return "El general solo puede estar en su palacio";
    if (t === 2 && !(N.palacio(f, c, n) && (f + c) % 2 === (n ? 1 : 0) )) return "El consejero solo pisa el centro y las esquinas del palacio";
    if (t === 3 && !ELE[n].has(i)) return "El elefante solo puede pisar siete puntos de su lado";
    if (t === 7 && (n ? f < 3 || (f < 5 && c % 2) : f > 6 || (f > 4 && c % 2))) return "Un soldado no puede haber llegado a ese punto";
    return "";
  }
  const ELE = [["c0", "g0", "a2", "e2", "i2", "c4", "g4"], ["c9", "g9", "a7", "e7", "i7", "c5", "g5"]].map(l => new Set(l.map(N.punto)));
  function tocar(i) {
    if (X.modo === "mover") return false; const p = X.pasos[X.k];
    if (X.modo === "poner") {
      const b = X.b.slice();
      if (!X.mano) { if (b[i]) { b[i] = 0; editar(b); } return true; }
      if (b[i]) { b[i] = 0; } const antes = X.b; X.b = b; const mal = cabe(X.mano, i); X.b = antes;
      if (mal) { X.est.textContent = mal; sonar("mal"); return true; } b[i] = X.mano; sonar("mover"); editar(b); return true;
    }
    if (X.ini == null) { X.ini = i; X.tab.setFlechas(aFl(p.flechas), [...p.senales, { i, color: X.color }]); X.est.textContent = "Toca el destino de la flecha, o el mismo punto para marcarlo."; return true; }
    const de = X.ini; X.ini = null; const l = de === i ? p.senales : p.flechas, k = l.findIndex(x => (de === i ? x.i === i : x.de === de && x.a === i));
    if (k >= 0) l.splice(k, 1); else l.push(de === i ? { i, color: X.color } : { de, a: i, color: X.color }); X.est.textContent = ""; X.tab.setFlechas(aFl(p.flechas), p.senales); return true;
  }
  const valorar = () => X.barra.valorar({ fen: X.pasos[X.k].fen });
  function pintar() {
    valorar();
    X.modos.replaceChildren(...[["mover", "Mover"], ["poner", "Poner y quitar"], ["flecha", "Flechas"]].map(([m, t]) => el("button", { class: "chip", "aria-pressed": String(X.modo === m), onclick: () => { X.modo = m; X.ini = null; X.tab.seleccionar(null); pintar(); } }, t)));
    X.pal.replaceChildren(...(X.modo === "poner" ? [el("button", { class: "goma", "aria-pressed": String(!X.mano), onclick: () => { X.mano = 0; pintar(); } }, "Quitar"), ...[1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].map(p => el("button", { "aria-pressed": String(X.mano === p), onclick: () => { X.mano = p; pintar(); }, html: Fichas.imagen(p, Datos.aj) }))]
      : X.modo === "flecha" ? [["verde", "Verde"], ["rojo", "Rojo"], ["azul", "Azul"], ["amarillo", "Amarillo"]].map(([c, t]) => el("button", { class: "goma " + c, "aria-pressed": String(X.color === c), onclick: () => { X.color = c; pintar(); } }, t)) : [el("p", { class: "nota" }, "Mueve fichas de cualquier bando. Cada cambio es un paso que luego puedes repasar.")]));
    X.cuenta.textContent = `Paso ${X.k + 1} de ${X.pasos.length}`; X.bReglas.textContent = X.reglas ? "Con reglas" : "Movimiento libre";
  }
  async function mejor() {
    const x = X, k = X.k, j = new N.Juego(X.pasos[k].fen), g = l => j.b.filter(p => p === (1 | l)).length; if (g(0) !== 1 || g(8) !== 1) return aviso("Hacen falta los dos generales"); if (j.enJaque(j.turno ^ 8)) j.turno ^= 8; if (j.enJaque(j.turno ^ 8)) return aviso("Los dos generales están en jaque"); if (!j.legales().length) return aviso("No hay jugadas posibles");
    X.est.textContent = "Pensando…"; const r = await Analista.pensar({ fen: j.fen(), ms: 1200 }); if (X !== x || X.k !== k || !r) return;
    const de = N.punto(r.jugada.slice(0, 2)), a = N.punto(r.jugada.slice(2)), p = X.pasos[k]; X.tab.setFlechas([...aFl(p.flechas), { de, a, color: "azul" }], p.senales); X.est.textContent = `${j.turno ? "Negras" : "Rojas"}: ${App.jugada(j.b, de, a)} · ${Analista.texto(r, j.turno)}`;
  }
  async function guardar() {
    const x = X, t = await UI.modal({ titulo: "Guardar la explicación", contenido: el("label", {}, "Título", el("input", { type: "text", id: "titulo-exp", maxlength: 60, value: X.g ? X.g.titulo : "" })), botones: [{ texto: "Cancelar", valor: null }, { texto: "Guardar", clase: "prim", valor: c => c.querySelector("input").value.trim() || "Explicación" }] });
    if (!t || X !== x) return; if (X.g) Object.assign(X.g, { titulo: t, pasos: X.pasos }); else Datos.d.explicaciones.unshift(X.g = { titulo: t, pasos: X.pasos }); X.g.pasos = JSON.parse(JSON.stringify(X.pasos)); Datos.guardar(); aviso("Explicación guardada");
  }
})();
