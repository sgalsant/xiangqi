/* Tablero táctil: 9 columnas por 10 filas; las fichas van en las intersecciones. Se toca la ficha y luego el destino, o se arrastra. */
(function () {
  const COLORES = { verde: "#1d8a4e", rojo: "#d3301f", azul: "#1f6fd0", amarillo: "#f0a500" };
  const NUM_CH = "一二三四五六七八九";
  class Tablero {
    /* op: puedeMover(i, ficha), destinos(i), alMover(de, a), alTocar(i) → true si ya se ha atendido, alSeleccionar(i | null), alNoPermitido(de, a) */
    constructor(caja, op = {}) {
      this.op = op; this.girado = !!op.girado; this.b = new Int8Array(90); this.sel = null;
      this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      this.svg.setAttribute("viewBox", "-82 -92 964 1084"); this.svg.setAttribute("class", "tablero"); this.svg.setAttribute("role", "img");
      this.svg.innerHTML = `<g class="base"></g><g class="marcas"></g><g class="piezas"></g><g class="flechas"></g>`;
      [this.gBase, this.gMarcas, this.gPiezas, this.gFlechas] = this.svg.children;
      this.ficha = new Map(); this.ultima = null; this.jaque = null; this.flechas = []; this.senales = []; this.estrellas = []; this.bloqueos = [];
      caja.append(this.svg); this.pintarBase(); this.eventos();
    }
    get aspecto() { return { juego: Datos.aj.juego, estilo: Datos.aj.estilo, ...(this.op.aspecto || {}) }; }
    xy(i) { const c = N.col(i), f = N.fila(i); return this.girado ? [(8 - c) * 100, (9 - f) * 100] : [c * 100, f * 100]; }
    pintarBase() {
      const L = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`; let d = "";
      for (let f = 0; f < 10; f++) d += L(0, f * 100, 800, f * 100);
      for (let c = 0; c < 9; c++) d += c % 8 ? L(c * 100, 0, c * 100, 400) + L(c * 100, 500, c * 100, 900) : L(c * 100, 0, c * 100, 900);
      for (const y of [0, 700]) d += L(300, y, 500, y + 200) + L(500, y, 300, y + 200);
      // Esquinas donde empiezan cañones y soldados
      for (const [c, f] of [[1, 2], [7, 2], [1, 7], [7, 7], ...[0, 2, 4, 6, 8].flatMap(c => [[c, 3], [c, 6]])])
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) if (c * 100 + sx * 10 >= 0 && c * 100 + sx * 10 <= 800) d += `M${c * 100 + sx * 9} ${f * 100 + sy * 26}v${-sy * 17}h${sx * 17}`;
      const letra = (ch, x) => `<g transform="translate(${x} 450) scale(.56)"><path d="${CARACTERES[ch]}"/></g>`;
      const chino = Datos.aj.notacion === "china";
      let num = "";
      for (let c = 0; c < 9; c++) {
        const x = c * 100, arriba = this.girado ? N.columnaDe(81 + 8 - c, 0) : c + 1, abajo = this.girado ? 9 - c : 9 - c;   // cada bando cuenta desde su derecha
        const t = (n, rojo) => (chino && rojo ? NUM_CH[n - 1] : n);
        num += `<text x="${x}" y="-70">${t(arriba, this.girado)}</text><text x="${x}" y="972">${t(abajo, !this.girado)}</text>`;
      }
      this.gBase.innerHTML = `<rect x="-82" y="-92" width="964" height="1084" rx="16" fill="#6b3214"/><rect x="-70" y="-50" width="940" height="1000" rx="6" fill="#e9bd74"/>
        <rect x="0" y="400" width="800" height="100" fill="#8fb9b4" opacity=".5"/><g fill="#7a3f17" opacity=".12"><rect x="300" width="200" height="200"/><rect x="300" y="700" width="200" height="200"/></g>
        <path d="${d}" fill="none" stroke="#5a2c10" stroke-width="3"/><rect x="-10" y="-10" width="820" height="920" fill="none" stroke="#5a2c10" stroke-width="6"/>
        <g fill="#5a2c10" opacity=".62">${letra("楚", 150)}${letra("河", 250)}${letra("漢", 550)}${letra("界", 650)}</g><g class="numeros">${num}</g>`;
    }
    /* Pone una posición. Si viene de una jugada (de, a), la ficha se desliza */
    poner(b, { de = null, a = null } = {}) {
      const antes = this.ficha; this.ficha = new Map(); this.b = Int8Array.from(b);
      const viva = de != null && antes.get(de);
      if (viva && this.b[a]) { antes.delete(de); this.ficha.set(a, viva); }
      for (let i = 0; i < 90; i++) {
        const p = this.b[i]; if (!p || this.ficha.has(i)) continue;
        const g = antes.get(i);
        if (g && g.p === p) { antes.delete(i); this.ficha.set(i, g); continue; }
        this.ficha.set(i, this.nueva(p));
      }
      for (const [, g] of antes) { if (viva) setTimeout(() => g.remove(), 180); else g.remove(); }
      for (const [i, g] of this.ficha) { g.classList.toggle("mueve", g === viva); this.colocar(g, i); }
      if (viva) this.gPiezas.append(viva);
      this.seleccionar(null); this.describir();
    }
    nueva(p) {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.p = p; g.setAttribute("class", "pieza"); this.dibujar(g); this.gPiezas.append(g); return g;
    }
    dibujar(g) {
      const vuelta = this.op.enfrentadas && this.op.enfrentadas() && (g.p & 8 ? !this.girado : this.girado);
      g.innerHTML = `<g${vuelta ? ' transform="rotate(180)"' : ""}>${Fichas.svg(g.p, this.aspecto)}</g>`;
    }
    colocar(g, i) { const [x, y] = this.xy(i); g.style.transform = `translate(${x}px,${y}px)`; }
    redibujar() { this.pintarBase(); for (const [i, g] of this.ficha) { this.dibujar(g); this.colocar(g, i); } this.pintarMarcas(); this.pintarFlechas(); }
    girar(v = !this.girado) { this.girado = v; this.redibujar(); }
    describir() {
      const t = [0, 8].map(l => (l ? "Negras: " : "Rojas: ") + [...this.b].map((p, i) => (p && (p & 8) === l ? Fichas.info(p).nombre.toLowerCase() + " " + N.nombre(i) : "")).filter(Boolean).join(", "));
      this.svg.setAttribute("aria-label", "Tablero. " + t.join(". "));
    }
    marcar({ ultima = this.ultima, jaque = this.jaque } = {}) { this.ultima = ultima; this.jaque = jaque; this.pintarMarcas(); }
    setFlechas(flechas = [], senales = []) { this.flechas = flechas; this.senales = senales; this.pintarFlechas(); this.pintarMarcas(); }
    setEstrellas(l = []) { this.estrellas = l; this.pintarMarcas(); }
    seleccionar(i) {
      this.sel = i; this.dest = i == null ? [] : (this.op.destinos ? this.op.destinos(i) : []); this.bloqueos = i != null && this.op.verBloqueos && this.op.verBloqueos() ? bloqueos(this.b, i) : [];
      this.pintarMarcas(); if (this.op.alSeleccionar) this.op.alSeleccionar(i);
    }
    pintarMarcas() {
      let abajo = "", arriba = ""; const at = i => { const [x, y] = this.xy(i); return `transform="translate(${x} ${y})"`; };
      if (this.ultima) { const [a, b] = this.ultima; abajo += `<circle ${at(a)} r="17" fill="#1f6fd0" opacity=".55"/><rect ${at(b)} x="-50" y="-50" width="100" height="100" rx="12" fill="#1f6fd0" opacity=".42"/>`; }
      if (this.jaque != null && this.jaque >= 0) abajo += `<circle ${at(this.jaque)} r="62" fill="#e8331f" opacity=".6"/>`;
      for (const s of this.senales) abajo += `<circle ${at(s.i)} r="${this.b[s.i] ? 53 : 24}" fill="${COLORES[s.color]}" opacity=".78"/>`;
      if (this.sel != null) {
        abajo += `<circle ${at(this.sel)} r="55" fill="#f7d02c"/>`;
        for (const d of this.dest) arriba += this.b[d] ? `<circle ${at(d)} r="49" fill="none" stroke="#1d8a4e" stroke-width="9"/>` : `<circle ${at(d)} r="17" fill="#1d8a4e" stroke="#fff" stroke-width="3"/>`;
        for (const x of this.bloqueos) arriba += `<g ${at(x)}><circle r="21" fill="#d3301f" stroke="#fff" stroke-width="3"/><path d="M-9-9 9 9M9-9-9 9" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;
      }
      for (const e of this.estrellas) arriba += `<path ${at(e)} d="M0-30 8.8-12 28.5-9.3 14.3 4.6 17.6 24.3 0 15-17.6 24.3-14.3 4.6-28.5-9.3-8.8-12Z" fill="#f7c52c" stroke="#7a4a00" stroke-width="3"/>`;
      this.gMarcas.innerHTML = abajo; this.arriba = arriba; this.pintarArriba();
    }
    pintarFlechas() {
      this.lineas = this.flechas.map(({ de, a, color }) => {
        const [x1, y1] = this.xy(de), [x2, y2] = this.xy(a), l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, fx = x2 - ux * 34, fy = y2 - uy * 34;
        return `<g fill="${COLORES[color]}" stroke="${COLORES[color]}" opacity=".85"><path d="M${x1 + ux * 28} ${y1 + uy * 28}L${fx} ${fy}" stroke-width="15" stroke-linecap="round"/><path stroke="none" d="M${x2 - ux * 2} ${y2 - uy * 2}L${fx - uy * 25} ${fy + ux * 25}L${fx + uy * 25} ${fy - ux * 25}Z"/></g>`;
      }).join("");
      this.pintarArriba();
    }
    pintarArriba() { this.gFlechas.innerHTML = (this.lineas || "") + (this.arriba || ""); }
    /* Punto del tablero más cercano al dedo, o null si está lejos */
    puntoEn(ev) {
      const m = this.svg.getScreenCTM(); if (!m) return null;
      const x = (ev.clientX - m.e) / m.a, y = (ev.clientY - m.f) / m.d; let c = Math.round(x / 100), f = Math.round(y / 100);
      if (c < 0 || c > 8 || f < 0 || f > 9) return null;
      if (this.girado) { c = 8 - c; f = 9 - f; }
      return { i: f * 9 + c, x, y };
    }
    eventos() {
      const s = this.svg; let ini = null;
      s.addEventListener("pointerdown", ev => {
        const p = this.puntoEn(ev); if (!p) return; ev.preventDefault();
        const antes = this.sel;
        if (this.op.alTocar && this.op.alTocar(p.i)) { ini = null; return; }
        const ficha = this.b[p.i], mia = ficha && this.op.puedeMover && this.op.puedeMover(p.i, ficha);
        if (antes != null && antes !== p.i && this.dest.includes(p.i)) { this.jugar(antes, p.i); return; }
        if (mia) { if (antes !== p.i) this.seleccionar(p.i); ini = { i: p.i, x: ev.clientX, y: ev.clientY, antes: antes === p.i, id: ev.pointerId }; try { s.setPointerCapture(ev.pointerId); } catch (e) {} return; }
        if (antes != null) { if (this.op.alNoPermitido) this.op.alNoPermitido(antes, p.i); this.seleccionar(null); }
        else if (ficha && this.op.alNoPermitido) this.op.alNoPermitido(p.i, null);
      });
      s.addEventListener("pointermove", ev => {
        if (!ini || ev.pointerId !== ini.id) return;
        if (!ini.arrastra && Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) < 8) return;
        const g = this.ficha.get(ini.i), m = s.getScreenCTM(); if (!g) return;
        if (!ini.arrastra) { ini.arrastra = true; g.classList.remove("mueve"); this.gPiezas.append(g); }
        g.style.transform = `translate(${(ev.clientX - m.e) / m.a}px,${(ev.clientY - m.f) / m.d}px) scale(1.12)`;
      });
      const soltar = ev => {
        if (!ini || ev.pointerId !== ini.id) return; const x = ini; ini = null;
        const g = this.ficha.get(x.i);
        if (!x.arrastra) { if (x.antes) this.seleccionar(null); return; }
        const p = ev.type === "pointerup" ? this.puntoEn(ev) : null;
        if (g) this.colocar(g, x.i);
        if (!p || p.i === x.i) return;
        if (this.dest.includes(p.i)) this.jugar(x.i, p.i);
        else { if (this.op.alNoPermitido) this.op.alNoPermitido(x.i, p.i); this.seleccionar(null); }
      };
      s.addEventListener("pointerup", soltar); s.addEventListener("pointercancel", soltar);
    }
    jugar(de, a) { this.seleccionar(null); this.op.alMover(de, a); }
  }
  /* Fichas que cortan el paso: la pata del caballo o el ojo del elefante */
  function bloqueos(b, i) {
    const t = b[i] & 7, n = b[i] >> 3, l = t === N.H ? N.CABALLO[i] : t === N.E ? N.ELEFANTE[n][i] : [];
    return [...new Set(l.filter(([, x]) => b[x]).map(([, x]) => x))];
  }

  /* Por qué no se puede llevar la ficha de «de» a «a» (o por qué no se puede mover) */
  function motivo(j, de, a) {
    const b = j.b, p = b[de]; if (!p) return "";
    const t = p & 7, x = Fichas.info(p), q = a == null ? 0 : b[a];
    if ((p & 8) !== j.turno) return j.turno ? "Ahora juegan las negras" : "Ahora juegan las rojas";
    if (a == null) return `${x.el} no puede moverse ahora`;
    if (q && (q & 8) === (p & 8)) return "Ahí ya hay una ficha tuya";
    if (N.destinosBrutos(b, de).includes(a)) {
      const g = b.slice(); g[a] = p; g[de] = 0; const rey = g.indexOf(1 | (p & 8)), at = N.atacantes(g, p & 8);
      if (at.some(k => (g[k] & 7) === N.K)) return "Los dos generales quedarían cara a cara, y eso no está permitido";
      return j.enJaque() ? "Tu general seguiría en jaque" : rey === a ? "Ahí tu general estaría en jaque" : "Dejarías a tu general en jaque";
    }
    const n = p >> 3, df = Math.abs(N.fila(a) - N.fila(de)), dc = Math.abs(N.col(a) - N.col(de));
    if (t === N.H && N.CABALLO[de].some(([d]) => d === a)) return "Una ficha pegada al caballo le bloquea la pata por ese lado";
    if (t === N.E) { if (df === 2 && dc === 2) return N.ELEFANTE[n][de].some(([d]) => d === a) ? "Hay una ficha en medio, en el ojo del elefante" : "El elefante no puede cruzar el río"; }
    if ((t === N.K || t === N.A) && !N.palacio(N.fila(a), N.col(a), n)) return `${x.el} no puede salir del palacio`;
    if (t === N.C && (!df || !dc)) return q ? "Para capturar, el cañón necesita exactamente una ficha en medio" : "El cañón solo salta para capturar";
    if (t === N.R && (!df || !dc)) return "Hay una ficha en medio y el carro no salta";
    if (t === N.P) { const av = (N.fila(de) - N.fila(a)) * (n ? -1 : 1); if (av < 0) return "El soldado nunca retrocede"; if (!av && dc === 1) return "El soldado solo va hacia los lados después de cruzar el río"; }
    return x.mueve;
  }
  window.Tablero = Tablero; window.motivo = motivo;
})();
