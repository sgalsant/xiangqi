/* Utilidades de interfaz, datos guardados en el navegador y sonidos. */
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function el(tag, attrs = {}, ...hijos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    }
    for (const h of hijos.flat(3)) if (h != null && h !== false) e.append(h.nodeType ? h : document.createTextNode(h));
    return e;
  }
  /* Ventana. botones: [{ texto, valor, clase }]. Devuelve una promesa con el valor elegido (null si se cierra) */
  function modal({ titulo, contenido, botones = [{ texto: "Aceptar", valor: true, clase: "prim" }], cerrable = true, clase = "" }) {
    return new Promise(ok => {
      const antes = document.activeElement;
      const cerrar = v => { fondo.remove(); document.removeEventListener("keydown", tecla); if (antes && antes.focus) antes.focus(); ok(v); };
      const tecla = e => { if (e.key === "Escape" && cerrable) cerrar(null); };
      const cuerpo = el("div", { class: "modal-cuerpo" });
      if (typeof contenido === "string") cuerpo.innerHTML = contenido; else if (contenido) cuerpo.append(contenido);
      const caja = el("div", { class: "modal " + clase, role: "dialog", "aria-modal": "true", "aria-label": titulo }, el("h2", {}, titulo), cuerpo,
        el("div", { class: "botones" }, botones.map(b => el("button", { class: "btn " + (b.clase || ""), onclick: () => cerrar(typeof b.valor === "function" ? b.valor(cuerpo) : b.valor) }, b.texto))));
      const fondo = el("div", { class: "modal-fondo", onpointerdown: e => { if (e.target === fondo && cerrable) cerrar(null); } }, caja);
      document.addEventListener("keydown", tecla); document.body.append(fondo);
      const b = caja.querySelector(".prim") || caja.querySelector("button"); if (b) b.focus();
      UI.cerrarModal = () => cerrar(null);
    });
  }
  const confirmar = (titulo, texto, si = "Sí", no = "No") => modal({ titulo, contenido: `<p>${texto}</p>`, botones: [{ texto: no, valor: false }, { texto: si, valor: true, clase: "prim" }] });
  let tAviso;
  function aviso(texto) {
    let a = document.getElementById("aviso");
    if (!a) document.body.append(a = el("div", { id: "aviso", role: "status" }));
    a.textContent = texto; a.classList.add("visible"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("visible"), 2800);
  }
  /* Fila de opciones: [[valor, texto]…] */
  function opciones(lista, actual, alElegir, etiqueta) {
    const caja = el("div", { class: "chips", role: "group", "aria-label": etiqueta });
    const pintar = v => caja.replaceChildren(...lista.map(([x, t]) => el("button", { class: "chip", "aria-pressed": String(x === v), onclick: () => { pintar(x); alElegir(x); } }, t)));
    pintar(actual); return caja;
  }
  const barajar = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const fecha = iso => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const reloj = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  async function copiar(texto, hecho = "Copiado") {
    try { await navigator.clipboard.writeText(texto); aviso(hecho); }
    catch (e) { modal({ titulo: "Copia este texto", contenido: el("textarea", { class: "texto-copia", readonly: true, "aria-label": "Texto para copiar", onfocus: ev => ev.target.select() }, texto) }); }
  }
  window.UI = { esc, el, modal, confirmar, aviso, opciones, barajar, plural, fecha, reloj, copiar };

  /* ---------- Datos: todo en este navegador ---------- */
  const CLAVE = "xiangqi-datos", INI = { juego: "doble", estilo: "madera", ayuda: true, sonido: true, notacion: "wxf", animacion: true, enfrentadas: false, valorarPartida: false, valorarRepaso: true };
  let d = {};
  try { d = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) {}
  const completar = x => ({ partidas: [], explicaciones: [], lecciones: [], quiz: {}, problemas: {}, dominio: {}, ...x, ajustes: { ...INI, ...(x.ajustes || {}) } });
  d = completar(d);
  window.Datos = {
    get d() { return d; }, get aj() { return d.ajustes; },
    guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(d)); return true; } catch (e) { if (!this.avisado) { this.avisado = true; aviso("Este navegador no deja guardar datos: se perderán al cerrar"); } return false; } },
    ajustar(x) { Object.assign(d.ajustes, x); this.guardar(); },
    partida(p) { const i = d.partidas.findIndex(x => x.id === p.id); if (i < 0) d.partidas.unshift(p); else d.partidas[i] = p; d.partidas = d.partidas.slice(0, 300); this.guardar(); },
    /* Una ficha se da por reconocida tras 3 aciertos seguidos con su carácter tradicional */
    dominada: p => (d.dominio["trad" + p] || 0) >= 3,
    reemplazar(x) { d = completar(x); this.guardar(); },
    texto: () => JSON.stringify(d)
  };

  /* ---------- Sonidos sintetizados ---------- */
  let ac;
  function tono(f, dur, vol, t0 = 0, tipo = "triangle") {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = ac || new A(); if (ac.state === "suspended") ac.resume();
    const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const SON = { mover: [[300, .08, .4]], captura: [[190, .14, .5], [420, .06, .25, .02]], jaque: [[660, .12, .3], [880, .15, .3, .12]], bien: [[523, .12, .25], [784, .2, .25, .1]],
    mal: [[160, .15, .3, 0, "sawtooth"]], fin: [[392, .3, .3], [523, .3, .3, .16], [659, .4, .3, .32]], tiempo: [[880, .2, .2, 0, "square"], [440, .3, .2, .2, "square"]] };
  window.sonar = x => { if (Datos.aj.sonido) try { SON[x].forEach(a => tono(...a)); } catch (e) {} };
})();
