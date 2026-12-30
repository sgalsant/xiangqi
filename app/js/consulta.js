/* Consulta rápida durante la partida: cómo se mueve cada ficha, con un dibujo, y las reglas principales. */
(function () {
  const { el } = UI;
  /* Dibujos en una cuadrícula de 5 × 5 con la ficha en [columna, fila]. va: puntos a los que llega · no: puntos bloqueados ·
     otras: [ficha, columna, fila] · captura: punto que se captura · rio y palacio: fondo */
  const recta = [[2, 0], [2, 1], [2, 3], [2, 4], [0, 2], [1, 2], [3, 2], [4, 2]];
  const DIBUJO = [null,
    { en: [2, 3], va: [[2, 2], [2, 4], [1, 3], [3, 3]], palacio: 1 },
    { en: [2, 3], va: [[1, 2], [3, 2], [1, 4], [3, 4]], palacio: 1 },
    { en: [2, 2], va: [[0, 0], [0, 4], [4, 4]], no: [[4, 0]], otras: [[15, 3, 1]] },
    { en: [2, 2], va: [[0, 1], [0, 3], [4, 1], [4, 3], [1, 4], [3, 4]], no: [[1, 0], [3, 0]], otras: [[15, 2, 1]] },
    { en: [2, 2], va: recta },
    { en: [0, 2], va: [[1, 2], [0, 0], [0, 1], [0, 3], [0, 4]], otras: [[7, 2, 2], [12, 4, 2]], captura: [4, 2] },
    { en: [1, 3], va: [[1, 2]], dos: { en: [3, 1], va: [[3, 0], [2, 1], [4, 1]] }, rio: 1 }];
  const PIE = [null, "", "", "Con el «ojo» ocupado no pasa.", "Con la «pata» bloqueada no va hacia ese lado.", "", "Captura saltando una ficha.", "Antes y después de cruzar el río."];
  function dibujo(t) {
    const d = DIBUJO[t], S = 60, at = ([c, f]) => `transform="translate(${c * S} ${f * S})"`;
    let x = d.palacio ? `<rect x="60" y="120" width="120" height="120" fill="#c98f45"/>` : d.rio ? `<rect y="120" width="240" height="60" fill="#8fb9b4"/>` : "", l = "";
    for (let i = 0; i < 5; i++) l += `M0 ${i * S}H240M${i * S} 0V240`; if (d.palacio) l += "M60 120 180 240M180 120 60 240";
    x += `<path d="${l}" stroke="#5a2c10" stroke-width="2" fill="none"/>`;
    const ficha = (p, q) => `<g ${at(q)}><g transform="scale(.56)">${Fichas.svg(p, Datos.aj)}</g></g>`, va = q => `<circle ${at(q)} r="9" fill="#1d8a4e" stroke="#fff" stroke-width="2"/>`;
    x += (d.otras || []).map(([p, c, f]) => ficha(p, [c, f])).join("") + d.va.map(va).join("") + ficha(t, d.en);
    if (d.dos) x += d.dos.va.map(va).join("") + ficha(t, d.dos.en);
    x += (d.no || []).map(q => `<g ${at(q)}><circle r="11" fill="#d3301f"/><path d="M-5-5 5 5M5-5-5 5" stroke="#fff" stroke-width="3"/></g>`).join("");
    if (d.captura) x += `<circle ${at(d.captura)} r="29" fill="none" stroke="#1d8a4e" stroke-width="5"/>`;
    return `<svg viewBox="-34 -34 308 308" role="img" aria-label="Movimiento: ${UI.esc(Fichas.info(t).mueve)}"><rect x="-34" y="-34" width="308" height="308" rx="12" fill="#e9bd74"/>${x}</svg>`;
  }
  const fichas = () => el("div", { class: "consulta" }, [1, 2, 3, 4, 5, 6, 7].map(t => { const x = Fichas.info(t);
    return el("article", {}, el("div", { class: "dibujo-mov", html: dibujo(t) }), el("div", {},
      el("div", { class: "cab" }, el("span", { class: "dos-fichas", html: Fichas.imagen(t, Datos.aj) + Fichas.imagen(t + 8, Datos.aj) }), el("div", {}, el("h3", {}, x.nombre), el("small", {}, `${Fichas.caracter(t)} ${Fichas.caracter(t + 8)} · letra ${x.letra} · valor ${x.valor}`))),
      el("p", {}, el("b", {}, x.mueve), " " + x.ojo), PIE[t] && el("p", { class: "nota" }, "En el dibujo: " + PIE[t][0].toLowerCase() + PIE[t].slice(1)))); }));
  const REGLAS = [["Cuánto vale cada ficha", ["Carro 9 · cañón 4,5 · caballo 4 · elefante 2 · consejero 2 · soldado 1, o 2 si ha cruzado el río.", "Antes de capturar una ficha defendida, resta: lo que ganas menos lo que te van a comer."]],
    ["Cómo se gana", ["Con jaque mate: el general está en jaque y no puede escapar.", "Dejando al rival sin jugadas legales, aunque no esté en jaque."]],
    ["Qué no se puede hacer", ["Dejar o poner a tu general en jaque.", "Dejar a los dos generales cara a cara en una columna sin nada en medio.", "Dar jaque sin parar repitiendo la posición: a la tercera vez, pierde quien lo da."]],
    ["Cuándo son tablas", ["Si la posición se repite tres veces sin jaque perpetuo.", "Si pasan 30 jugadas por bando sin capturas.", "Si nadie conserva fichas que puedan cruzar el río.", "Si las dos personas se ponen de acuerdo."]],
    ["Cómo salir de un jaque", ["Mover el general.", "Capturar la ficha que da jaque.", "Taparlo con otra ficha. Contra un cañón también sirve quitar la ficha que usa para saltar; contra un caballo, bloquearle la pata."]]];
  const reglas = () => el("div", { class: "texto" }, REGLAS.map(([t, l]) => [el("h3", {}, t), el("ul", {}, l.map(x => el("li", {}, x)))]));
  App.consulta = () => {
    const cuerpo = el("div", {}), ver = v => { cuerpo.replaceChildren(v === "f" ? fichas() : reglas()); const m = cuerpo.closest(".modal"); if (m) m.scrollTop = 0; };
    ver("f");
    return UI.modal({ titulo: "Fichas y reglas", clase: "ancha con-pie", botones: [{ texto: "Volver al tablero", valor: true, clase: "prim" }], contenido: el("div", {}, UI.opciones([["f", "Fichas"], ["r", "Reglas"]], "f", ver, "Qué consultar"), cuerpo) });
  };
  App.botonConsulta = () => el("button", { class: "btn peq", onclick: () => App.consulta() }, "Reglas");
})();
