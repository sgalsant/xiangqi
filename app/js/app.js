/* Arranque, cambio de pantalla, inicio, ajustes y partes comunes. */
(function () {
  const { el, modal, aviso } = UI;
  const App = window.App = {
    pantallas: {},
    ir(nombre, params = {}) {
      if (App.actual && App.actual.desmontar) App.actual.desmontar();
      const raiz = document.getElementById("app"); raiz.replaceChildren();
      App.actual = App.pantallas[nombre]; App.nombre = nombre; document.body.dataset.pantalla = nombre;
      App.actual.montar(raiz, params); window.scrollTo(0, 0);
    },
    /* Barra con título y botón de volver, y debajo el contenido */
    pantalla(raiz, titulo, { volver = "inicio", acciones = [], clase = "" } = {}) {
      const cuerpo = el("main", { class: "contenido " + clase });
      raiz.append(el("header", { class: "barra" }, volver ? el("button", { class: "btn peq", "aria-label": "Volver", onclick: () => (typeof volver === "function" ? volver() : App.ir(volver)) }, "←", el("span", { class: "largo" }, " Volver")) : null,
        el("h1", {}, titulo), el("div", { class: "acciones" }, acciones)), cuerpo);
      return cuerpo;
    },
    /* Pantalla con el tablero a un lado y un panel al otro */
    conTablero(raiz, titulo, op = {}) {
      const c = App.pantalla(raiz, titulo, { ...op, acciones: [op.sinConsulta ? null : App.botonConsulta(), ...(op.acciones || [])], clase: "juego " + (op.clase || "") });
      const zona = el("div", { class: "zona" }), panel = el("div", { class: "panel" }); c.append(zona, panel);
      return { zona, panel, cuerpo: c };
    },
    lista: (items, clase = "") => el("div", { class: "lista " + clase }, items),
    fila: ({ ficha, ico, titulo, sub, marca = "", clase = "", accion }) => el("button", { class: "item " + clase, onclick: accion },
      el("span", { class: "ico", html: ficha != null ? Fichas.imagen(ficha, { juego: "doble", estilo: "color" }) : UI.esc(ico || "") }), el("span", { class: "txt" }, el("b", {}, titulo), sub ? el("small", {}, sub) : null), marca ? el("span", { class: "marca" }, marca) : null),
    jugada: (b, de, a) => (Datos.aj.notacion === "china" ? N.china(b, de, a) : N.wxf(b, de, a)),
    /* Tabla de jugadas. jugadas: [«h2e2»…] */
    listaJugadas(caja, fen, jugadas, actual, alElegir) {
      const j = new N.Juego(fen), ini = j.turno ? 1 : 0, filas = [];
      jugadas.forEach((u, i) => {
        const de = N.punto(u.slice(0, 2)), a = N.punto(u.slice(2)), t = App.jugada(j.b, de, a), k = i + ini; j.mover(de, a);
        if (k % 2 === 0 || !filas.length) filas.push(el("li", {}, el("span", { class: "num" }, `${(k >> 1) + 1}.`), k % 2 ? el("span", {}, "…") : null));
        filas[filas.length - 1].append(el("button", { class: i + 1 === actual ? "actual" : "", disabled: !alElegir, onclick: () => alElegir(i + 1) }, t));
      });
      caja.replaceChildren(filas.length ? el("ol", {}, filas) : el("p", { class: "nota" }, "Aún no hay jugadas."));
      const x = caja.querySelector(".actual"); if (x) caja.scrollTop += x.getBoundingClientRect().bottom - caja.getBoundingClientRect().bottom + 8;
    },
    /* Tarjeta de la ficha tocada: carácter, nombre y cómo se mueve */
    tarjetaFicha(p) {
      if (!p) return el("p", { class: "nota" }, "Toca una ficha para ver su nombre y cómo se mueve.");
      const x = Fichas.info(p), n = p >> 3;
      return el("div", { class: "ficha-info" }, el("div", { html: Fichas.imagen(p, { juego: "guia", estilo: Datos.aj.estilo }) }),
        el("div", {}, el("b", {}, x.nombre), el("span", { class: "pinyin" }, ` ${Fichas.caracter(p)} · ${x.pinyin[n]}`), el("p", {}, x.mueve + " " + x.ojo), (p & 7) > 1 ? el("small", { class: "nota" }, `Valor: ${x.valor}`) : null));
    },
    /* Ventana para elegir fichas, color y notación */
    async aspecto() {
      const a = Datos.aj, muestra = el("div", { class: "muestra" }), sets = el("div", { class: "sets" });
      const pintar = () => {
        muestra.innerHTML = [1, 2, 3, 4, 5, 6, 7].map(p => Fichas.imagen(p, a)).join("") + [9, 10, 11, 12, 13, 14, 15].map(p => Fichas.imagen(p, a)).join("");
        sets.replaceChildren(...Fichas.JUEGOS.map(s => el("button", { class: "set", "aria-pressed": String(s.id === a.juego), onclick: () => { Datos.ajustar({ juego: s.id }); pintar(); } },
          el("span", { html: [5, 12].map(p => Fichas.imagen(p, { juego: s.id, estilo: a.estilo })).join("") }), el("span", {}, el("b", {}, s.nombre), el("small", {}, s.nota)))));
      };
      pintar();
      const si = [[true, "Sí"], [false, "No"]];
      await modal({ titulo: "Aspecto", clase: "ancha", botones: [{ texto: "Listo", valor: true, clase: "prim" }], contenido: el("div", {}, muestra, sets,
        el("h3", {}, "Color de las fichas"), UI.opciones(Fichas.ESTILOS.map(e => [e.id, e.nombre]), a.estilo, v => { Datos.ajustar({ estilo: v }); pintar(); }, "Color"),
        el("h3", {}, "Notación de las jugadas"), UI.opciones([["wxf", "Internacional: C2=5"], ["china", "China: 炮二平五"]], a.notacion, v => Datos.ajustar({ notacion: v }), "Notación"),
        el("h3", {}, "Fichas negras giradas, para jugar cara a cara"), UI.opciones(si, a.enfrentadas, v => Datos.ajustar({ enfrentadas: v }), "Cara a cara"),
        el("h3", {}, "Sonido"), UI.opciones(si, a.sonido, v => { Datos.ajustar({ sonido: v }); sonar("mover"); }, "Sonido")) });
      if (App.actual.redibujar) App.actual.redibujar();
    },
    botonAspecto: () => el("button", { class: "btn peq", onclick: () => App.aspecto() }, "Aspecto"),
    aspectoTablero: { enfrentadas: () => Datos.aj.enfrentadas },
    pausa: () => Datos.d.partidas.filter(p => !p.final)
  };

  App.pantallas.inicio = {
    montar(raiz) {
      const n = App.pausa().length, d = Datos.d, reconocidas = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].filter(Datos.dominada).length;
      const t = (clase, p, titulo, sub, ir) => el("button", { class: "tarjeta " + clase, onclick: () => App.ir(ir) }, el("span", { class: "dib", html: Fichas.imagen(p, { juego: "dibujo", estilo: "color" }) }), el("span", {}, el("b", {}, titulo), el("small", {}, sub)));
      const muestra = el("div", { class: "portada-tablero", "aria-hidden": "true" });
      raiz.append(el("main", { class: "inicio" },
        el("section", { class: "portada" }, el("div", { class: "portada-txt" },
          el("h1", {}, el("svg", { class: "xq" }), "Ajedrez chino"), el("p", {}, "Aprende xiangqi desde cero, aunque hoy no distingas un carácter de otro."),
          el("div", { class: "fila" }, el("button", { class: "btn prim grande", onclick: () => App.ir("aprender") }, "Aprender"), el("button", { class: "btn claro grande", onclick: () => App.ir("nueva") }, "Jugar"))), muestra),
        n ? el("button", { class: "continuar", onclick: () => App.ir("guardadas") }, `Tienes ${UI.plural(n, "partida", "partidas")} sin terminar. Continuar`) : null,
        el("section", { class: "tarjetas" },
          t("c1", 12, "Aprende las fichas", `${reconocidas} de 14 reconocidas`, "fichas"),
          t("c2", 1, "Tutorial", `${d.lecciones.length} de ${LECCIONES.length} lecciones`, "tutorial"),
          t("c3", 6, "Contra la máquina", "Cinco niveles, con pistas", "maquina"),
          t("c4", 7, "Partida para dos", "En esta misma pantalla", "nueva"),
          t("c5", 13, "Problemas", `${Object.values(d.problemas).filter(x => x === 1).length} de ${PROBLEMAS.length} resueltos`, "problemas"),
          t("c6", 3, "Explicación", "Monta posiciones y dibuja flechas", "explicacion"),
          t("c7", 10, "Partidas históricas", `${HISTORICAS.length} partidas de torneo`, "historicas"),
          t("c8", 5, "Partidas guardadas", UI.plural(d.partidas.length + d.explicaciones.length, "guardada", "guardadas"), "guardadas")),
        el("footer", { class: "pie" }, el("button", { onclick: () => App.aspecto() }, "Aspecto de las fichas"), el("button", { onclick: () => App.ir("creditos") }, "Copias, créditos y reglas usadas"))));
      const xq = raiz.querySelector(".xq"); xq.outerHTML = `<svg class="xq" viewBox="0 0 210 100" role="img" aria-label="象棋"><g fill="currentColor"><path transform="translate(50 50) scale(.96)" d="${CARACTERES["象"]}"/><path transform="translate(158 50) scale(.96)" d="${CARACTERES["棋"]}"/></g></svg>`;
      this.tab = new Tablero(muestra, {}); this.tab.poner(new N.Juego().b); this.animar();
    },
    /* Portada: unas jugadas de apertura en bucle */
    animar() {
      const l = ["h2e2", "h9g7", "h0g2", "i9h9", "i0h0", "b9c7", "g3g4", "c6c5"]; let j = new N.Juego(), k = 0;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      this.reloj = setInterval(() => { if (k === l.length) { j = new N.Juego(); k = 0; this.tab.marcar({ ultima: null }); this.tab.poner(j.b); return; } const u = l[k++], de = N.punto(u.slice(0, 2)), a = N.punto(u.slice(2)); j.mover(de, a); this.tab.poner(j.b, { de, a }); this.tab.marcar({ ultima: [de, a] }); }, 1900);
    },
    redibujar() { App.ir("inicio"); },
    desmontar() { clearInterval(this.reloj); }
  };

  App.pantallas.creditos = {
    montar(raiz) {
      const c = App.pantalla(raiz, "Copias, créditos y reglas", { clase: "texto" }), motor = el("b", {}, "…");
      Analista.listo.then(() => { motor.textContent = Analista.nombre(); });
      c.append(el("h2", {}, "Copia de seguridad"), el("p", {}, "Todo se guarda solo en este navegador. Copia el texto y guárdalo donde quieras para no perderlo o para llevarlo a otro equipo."),
        el("div", { class: "fila" }, el("button", { class: "btn", onclick: () => UI.copiar(Datos.texto(), "Copia de seguridad copiada") }, "Copiar mis datos"),
          el("button", { class: "btn", onclick: async () => {
            const r = await modal({ titulo: "Recuperar una copia", contenido: el("div", {}, el("p", {}, "Pega aquí el texto. Sustituye los datos actuales."), el("textarea", { class: "texto-copia", id: "copia", "aria-label": "Texto de la copia" })), botones: [{ texto: "Cancelar", valor: null }, { texto: "Recuperar", clase: "prim", valor: x => x.querySelector("textarea").value }] });
            if (!r) return; try { const x = JSON.parse(r); if (!Array.isArray(x.partidas) || !x.ajustes) throw 0; Datos.reemplazar(x); aviso("Datos recuperados"); } catch (e) { aviso("Ese texto no es una copia válida"); }
          } }, "Recuperar una copia")),
        el("h2", {}, "Reglas que aplica la aplicación"),
        el("ul", {}, ["Gana quien da mate o deja al rival sin jugadas legales.", "Pierde quien repite tres veces la posición dando jaque en todas sus jugadas.", "Son tablas la triple repetición sin jaque perpetuo, 30 jugadas por bando sin capturas (el límite de xiangqi.com; en otros torneos cambia) y las posiciones sin fichas que puedan cruzar el río.",
          "La persecución perpetua de una ficha también está prohibida en los reglamentos, pero necesita un árbitro: aquí no se detecta."].map(t => el("li", {}, t))),
        el("h2", {}, "Créditos"),
        el("ul", {}, el("li", {}, "Motor de análisis en uso: ", motor, ". Fairy-Stockfish (GPL-3.0) se usa si está instalado y el servidor lo permite."),
          el("li", {}, "Problemas y partidas históricas: Wukong Xiangqi, de Maksym Korzh (MIT). Comprobados jugada a jugada."),
          el("li", {}, "Caracteres: Noto Serif CJK (SIL OFL 1.1). Caballo: DejaVu Sans. El resto de dibujos son propios.")));
    }
  };
  App.arrancar = () => {
    App.ir("inicio");
    if ("serviceWorker" in navigator && location.protocol === "https:" && window.top === window) navigator.serviceWorker.register("sw.js").catch(() => {});
  };
})();
