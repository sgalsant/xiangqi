/* Reglas del ajedrez chino (xiangqi). Sin interfaz: lo usan la página, el motor (en un Web Worker) y las pruebas.
 *
 * Tablero: 90 puntos, índice = fila * 9 + columna. La fila 0 es la de arriba (negras) y la 9, la de abajo (rojas).
 * Ficha: tipo (1 a 7) para las rojas y tipo + 8 para las negras. 0 = vacío.
 * Punto con nombre: columna a-i y fila 0-9 contando desde las rojas («e0» es el general rojo). Jugada: «h2e2».
 * Todo va dentro de una función para poder enviarla entera al Web Worker, también al abrir la página como archivo. */
function fabricaNucleo() {
  const K = 1, A = 2, E = 3, H = 4, R = 5, C = 6, P = 7;
  const LETRA_FEN = ["", "K", "A", "B", "N", "R", "C", "P"];
  const TIPO_FEN = { K: 1, A: 2, B: 3, E: 3, N: 4, H: 4, R: 5, C: 6, P: 7 };
  const LETRA_WXF = ["", "K", "A", "E", "H", "R", "C", "P"];          // letras de la notación internacional (WXF)
  const INICIAL = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1";
  const LIMITE_SIN_CAPTURA = 60;                                       // 30 jugadas por bando
  const COL = "abcdefghi";
  const fila = i => (i / 9) | 0, col = i => i % 9;
  const nombre = i => COL[col(i)] + (9 - fila(i));
  const punto = s => (9 - +s[1]) * 9 + COL.indexOf(s[0]);
  const dentro = (f, c) => f >= 0 && f < 10 && c >= 0 && c < 9;
  const palacio = (f, c, negras) => c >= 3 && c <= 5 && (negras ? f >= 0 && f <= 2 : f >= 7 && f <= 9);

  /* ---------- Tablas de movimiento (se calculan una vez) ---------- */
  const RAYOS = [], CABALLO = [], CABALLO_A = [], ELEFANTE = [[], []], CONSEJERO = [[], []], GENERAL = [[], []], SOLDADO = [[], []];
  const RECTO = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let i = 0; i < 90; i++) {
    const f = fila(i), c = col(i);
    RAYOS[i] = RECTO.map(([df, dc]) => { const r = []; for (let a = f + df, b = c + dc; dentro(a, b); a += df, b += dc) r.push(a * 9 + b); return r; });
    CABALLO[i] = []; CABALLO_A[i] = CABALLO_A[i] || [];
    for (const [df, dc] of RECTO) for (const l of [-1, 1]) {
      const a = f + 2 * df + (df ? 0 : l), b = c + 2 * dc + (dc ? 0 : l);
      if (dentro(a, b)) CABALLO[i].push([a * 9 + b, (f + df) * 9 + c + dc]);   // [destino, pata]
    }
    for (const n of [0, 1]) {
      ELEFANTE[n][i] = DIAG.map(([df, dc]) => [f + 2 * df, c + 2 * dc, f + df, c + dc]).filter(([a, b]) => dentro(a, b) && (n ? a <= 4 : a >= 5)).map(([a, b, x, y]) => [a * 9 + b, x * 9 + y]);
      CONSEJERO[n][i] = DIAG.map(([df, dc]) => [f + df, c + dc]).filter(([a, b]) => palacio(a, b, n)).map(([a, b]) => a * 9 + b);
      GENERAL[n][i] = RECTO.map(([df, dc]) => [f + df, c + dc]).filter(([a, b]) => palacio(a, b, n)).map(([a, b]) => a * 9 + b);
      const cruzado = n ? f >= 5 : f <= 4, s = [[f + (n ? 1 : -1), c]];
      if (cruzado) s.push([f, c - 1], [f, c + 1]);
      SOLDADO[n][i] = s.filter(([a, b]) => dentro(a, b)).map(([a, b]) => a * 9 + b);
    }
  }
  for (let i = 0; i < 90; i++) for (const [d, pata] of CABALLO[i]) (CABALLO_A[d] = CABALLO_A[d] || []).push([i, pata]);

  /* Destinos de la ficha de «i» por su forma de moverse, sin mirar si su general queda en jaque */
  function destinosBrutos(b, i, sale = []) {
    const p = b[i], n = p >> 3, lado = p & 8;
    const libre = x => !b[x] || (b[x] & 8) !== lado;
    switch (p & 7) {
      case K: for (const x of GENERAL[n][i]) if (libre(x)) sale.push(x); break;
      case A: for (const x of CONSEJERO[n][i]) if (libre(x)) sale.push(x); break;
      case E: for (const [x, ojo] of ELEFANTE[n][i]) if (!b[ojo] && libre(x)) sale.push(x); break;
      case H: for (const [x, pata] of CABALLO[i]) if (!b[pata] && libre(x)) sale.push(x); break;
      case R: for (const r of RAYOS[i]) for (const x of r) { if (!b[x]) { sale.push(x); continue; } if (libre(x)) sale.push(x); break; } break;
      case C: for (const r of RAYOS[i]) { let salto = false; for (const x of r) { if (!salto) { if (b[x]) salto = true; else sale.push(x); } else if (b[x]) { if (libre(x)) sale.push(x); break; } } } break;
      case P: for (const x of SOLDADO[n][i]) if (libre(x)) sale.push(x); break;
    }
    return sale;
  }

  /* Fichas del bando contrario que atacan al general de «lado» (0 rojas, 8 negras). Incluye los generales enfrentados. */
  function atacantes(b, lado, todos = true) {
    const r = [], rey = b.indexOf(K | lado), otro = lado ^ 8;
    if (rey < 0) return r;
    for (let d = 0; d < 4; d++) {
      let vistas = 0;
      for (const x of RAYOS[rey][d]) {
        const p = b[x];
        if (!p) continue;
        if (!vistas) { if (p === (R | otro) || (p === (K | otro) && d < 2)) { r.push(x); if (!todos) return r; } vistas = 1; }
        else { if (p === (C | otro)) { r.push(x); if (!todos) return r; } break; }
      }
    }
    for (const [x, pata] of CABALLO_A[rey]) if (b[x] === (H | otro) && !b[pata]) { r.push(x); if (!todos) return r; }
    const n = otro >> 3;
    for (const x of [rey + (n ? -9 : 9), col(rey) > 0 ? rey - 1 : -1, col(rey) < 8 ? rey + 1 : -1])
      if (x >= 0 && x < 90 && b[x] === (P | otro) && SOLDADO[n][x].includes(rey)) { r.push(x); if (!todos) return r; }
    return r;
  }
  const enJaque = (b, lado) => atacantes(b, lado, false).length > 0;

  function leerFen(fen) {
    const [piezas, turno] = fen.trim().split(/\s+/), b = new Int8Array(90);
    let i = 0;
    for (const ch of piezas) {
      if (ch === "/") continue;
      if (ch >= "1" && ch <= "9") { i += +ch; continue; }
      b[i++] = TIPO_FEN[ch.toUpperCase()] | (ch === ch.toLowerCase() ? 8 : 0);
    }
    return { b, turno: turno === "b" ? 8 : 0 };
  }
  function escribirFen(b, turno) {
    let s = "";
    for (let f = 0; f < 10; f++) {
      let v = 0;
      for (let c = 0; c < 9; c++) {
        const p = b[f * 9 + c];
        if (!p) { v++; continue; }
        if (v) { s += v; v = 0; }
        s += p & 8 ? LETRA_FEN[p & 7].toLowerCase() : LETRA_FEN[p];
      }
      if (v) s += v;
      if (f < 9) s += "/";
    }
    return s + (turno ? " b" : " w") + " - - 0 1";
  }

  /* Una partida: posición, jugadas hechas y cómo acaba */
  class Juego {
    constructor(fen = INICIAL) {
      Object.assign(this, leerFen(fen));
      this.historial = [];                       // { de, a, ficha, captura, jaque, clave }
      this.claveInicial = this.clave();
    }
    clave() { return this.b.join("") + this.turno; }
    fen() { return escribirFen(this.b, this.turno); }
    enJaque(lado = this.turno) { return enJaque(this.b, lado); }
    general(lado) { return this.b.indexOf(K | lado); }
    /* ¿Dejaría a su general en jaque? */
    legal(de, a) {
      const b = this.b, p = b[de], q = b[a];
      b[a] = p; b[de] = 0;
      const mal = enJaque(b, p & 8);
      b[de] = p; b[a] = q;
      return !mal;
    }
    destinos(de) { const p = this.b[de]; return p && (p & 8) === this.turno ? destinosBrutos(this.b, de).filter(a => this.legal(de, a)) : []; }
    legales() {
      const r = [];
      for (let i = 0; i < 90; i++) if (this.b[i] && (this.b[i] & 8) === this.turno) for (const a of this.destinos(i)) r.push([i, a]);
      return r;
    }
    mover(de, a) {
      const ficha = this.b[de], captura = this.b[a];
      this.b[a] = ficha; this.b[de] = 0; this.turno ^= 8;
      const j = { de, a, ficha, captura, jaque: enJaque(this.b, this.turno) };
      j.clave = this.clave();
      this.historial.push(j);
      return j;
    }
    deshacer() {
      const j = this.historial.pop();
      if (!j) return null;
      this.b[j.de] = j.ficha; this.b[j.a] = j.captura; this.turno ^= 8;
      return j;
    }
    /* Final de la partida, o null si sigue. gana: 0 rojas, 8 negras, null tablas */
    final() {
      const t = this.turno, h = this.historial;
      if (!this.legales().length) return { gana: t ^ 8, causa: this.enJaque() ? "mate" : "ahogado" };
      if (![...this.b].some(p => (p & 7) >= H)) return { gana: null, causa: "material" };
      const rep = this.repeticion();
      if (rep.veces >= 3) {
        if (rep.jaqueDe != null) return { gana: rep.jaqueDe ^ 8, causa: "perpetuo" };
        return { gana: null, causa: "repeticion" };
      }
      if (h.length >= LIMITE_SIN_CAPTURA && h.slice(-LIMITE_SIN_CAPTURA).every(j => !j.captura)) return { gana: null, causa: "limite" };
      return null;
    }
    /* Veces que ha aparecido la posición y qué bando ha dado jaque en todas sus jugadas desde la primera vez */
    repeticion() {
      const h = this.historial, k = h.length ? h[h.length - 1].clave : this.claveInicial;
      let veces = 0, desde = -1;
      if (this.claveInicial === k) { veces++; desde = 0; }
      h.forEach((j, i) => { if (j.clave === k) { if (!veces) desde = i + 1; veces++; } });
      let jaqueDe = null;
      if (veces > 1) {
        const tramo = h.slice(desde), siempre = l => tramo.filter(j => (j.ficha & 8) === l).every(j => j.jaque);
        const r = siempre(0), n = siempre(8);
        if (r !== n) jaqueDe = r ? 0 : 8;
      }
      return { veces, jaqueDe };
    }
  }

  /* ---------- Notación ---------- */
  const columnaDe = (i, negras) => (negras ? col(i) + 1 : 9 - col(i));   // cada bando cuenta desde su derecha
  function partesJugada(b, de, a) {
    const p = b[de], n = p & 8, t = p & 7, avance = (fila(de) - fila(a)) * (n ? -1 : 1);
    const op = avance > 0 ? "+" : avance < 0 ? "-" : "=";
    const recta = t === K || t === R || t === C || t === P;
    const cifra = op !== "=" && recta ? Math.abs(avance) : columnaDe(a, n);
    let orden = null, total = 1, varias = false;
    if (t >= H) {                                                       // dos fichas iguales en la misma columna: delantera y trasera
      const iguales = [], cuenta = {};
      for (let i = 0; i < 90; i++) if (b[i] === p) { cuenta[col(i)] = (cuenta[col(i)] || 0) + 1; if (col(i) === col(de)) iguales.push(i); }
      if (iguales.length > 1) { if (n) iguales.reverse(); orden = iguales.indexOf(de); total = iguales.length; varias = Object.values(cuenta).filter(x => x > 1).length > 1; }
    }
    return { t, n, op, cifra, col: columnaDe(de, n), orden, total, varias };
  }
  function wxf(b, de, a) {
    const x = partesJugada(b, de, a);
    if (x.orden != null && (x.total > 2 || x.varias)) return `${x.orden + 1}${x.col}${x.op}${x.cifra}`;
    return LETRA_WXF[x.t] + (x.orden != null ? (x.orden ? "-" : "+") : x.col) + x.op + x.cifra;
  }
  const CHINO = [["", "帅", "仕", "相", "马", "车", "炮", "兵"], ["", "将", "士", "象", "马", "车", "炮", "卒"]];
  function china(b, de, a) {
    const x = partesJugada(b, de, a), num = v => (x.n ? String(v) : "一二三四五六七八九"[v - 1]);
    const f = CHINO[x.n >> 3][x.t], op = { "+": "进", "-": "退", "=": "平" }[x.op];
    const ini = x.orden == null ? f + num(x.col)
      : x.total > 2 || x.varias ? (x.total === 3 && !x.varias ? "前中后"[x.orden] + f : "一二三四五"[x.orden] + num(x.col)) : (x.orden ? "后" : "前") + f;
    return ini + op + num(x.cifra);
  }

  return { K, A, E, H, R, C, P, INICIAL, LETRA_WXF, LETRA_FEN, LIMITE_SIN_CAPTURA, RAYOS, CABALLO, ELEFANTE, CONSEJERO, GENERAL, SOLDADO,
    fila, col, nombre, punto, palacio, destinosBrutos, atacantes, enJaque, leerFen, escribirFen, Juego, partesJugada, wxf, china, columnaDe };
}
var N = fabricaNucleo();
if (typeof module !== "undefined") module.exports = { fabricaNucleo, N };
