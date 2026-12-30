/* Motor de juego propio: búsqueda alfa-beta con tabla de posiciones, y buscador de mates dando siempre jaque.
 * En la página funciona dentro de un Web Worker (ver MotorCliente, abajo), así que no bloquea el tablero.
 * Valores en centésimas de soldado, siempre para quien mueve. */
function fabricaMotor(N) {
  const { K, A, E, H, R, C, P } = N;
  const MATE = 30000;
  // Valores orientativos habituales en los manuales: carro 9, cañón y caballo 4-4,5, consejero y elefante 2, soldado 1 (2 al cruzar)
  const BASE = [0, 0, 200, 200, 400, 900, 450, 100];
  /* Valor de cada ficha en cada punto: el de la ficha más un pequeño ajuste por estar activa o bien colocada */
  const VAL = [];
  for (let p = 0; p < 16; p++) {
    VAL[p] = new Int16Array(90);
    const t = p & 7; if (!t) continue;
    for (let i = 0; i < 90; i++) {
      const f = p & 8 ? 9 - N.fila(i) : N.fila(i), c = N.col(i), centro = 4 - Math.abs(4 - c), av = 9 - f;   // av: filas avanzadas
      let v = BASE[t];
      if (t === K) v += av === 0 ? 10 : -15 * av;
      if (t === A) v += c === 4 ? 6 : 0;
      if (t === E) v += c === 4 ? 10 : 0;
      if (t === H) v += centro * 4 + (av === 0 ? -20 : av >= 5 && av <= 8 ? 25 : 5) - (c === 0 || c === 8 ? 15 : 0);
      if (t === R) v += centro * 2 + (av === 0 && (c === 0 || c === 8) ? -20 : 0) + (av >= 5 ? 10 : 0);
      if (t === C) v += c === 4 ? 18 : 0;
      if (t === P) v += av >= 5 ? 80 + centro * 12 + (av >= 6 && av <= 8 ? 25 : 0) - (av === 9 ? 70 : 0) : av === 4 ? 12 : 0;
      VAL[p][i] = p & 8 ? -v : v;
    }
  }
  let semilla = 20261230;
  const azar32 = () => { semilla ^= semilla << 13; semilla ^= semilla >>> 17; semilla ^= semilla << 5; return semilla | 0; };
  const Z1 = [], Z2 = [];
  for (let p = 0; p < 16; p++) { Z1.push(Int32Array.from({ length: 90 }, azar32)); Z2.push(Int32Array.from({ length: 90 }, azar32)); }
  const T1 = azar32(), T2 = azar32();
  const TAM = 1 << 18, tk = new Int32Array(TAM), tv = new Int16Array(TAM), tp = new Int8Array(TAM), tb = new Int8Array(TAM), tm = new Int16Array(TAM);

  let b, turno, suma, k1, k2, pila, nodos, fin, parar, historia, asesinas;
  function cargar(fen, jugadas = []) {
    const x = N.leerFen(fen); b = x.b; turno = x.turno; suma = 0; k1 = 0; k2 = 0; pila = [];
    for (let i = 0; i < 90; i++) if (b[i]) { suma += VAL[b[i]][i]; k1 ^= Z1[b[i]][i]; k2 ^= Z2[b[i]][i]; }
    if (turno) { k1 ^= T1; k2 ^= T2; }
    for (const m of jugadas) hacer(N.punto(m.slice(0, 2)), N.punto(m.slice(2, 4)));
    historia = new Int32Array(90 * 90); asesinas = [];
  }
  /* Hace la jugada. Devuelve false (sin hacerla) si deja en jaque a su propio general */
  function hacer(de, a) {
    const p = b[de], q = b[a];
    b[a] = p; b[de] = 0;
    if (N.enJaque(b, turno)) { b[de] = p; b[a] = q; return false; }
    pila.push({ de, a, p, q, k1, k2, suma, jaque: false });
    suma += VAL[p][a] - VAL[p][de]; k1 ^= Z1[p][a] ^ Z1[p][de] ^ T1; k2 ^= Z2[p][a] ^ Z2[p][de] ^ T2;
    if (q) { suma -= VAL[q][a]; k1 ^= Z1[q][a]; k2 ^= Z2[q][a]; }
    turno ^= 8;
    pila[pila.length - 1].jaque = N.enJaque(b, turno);
    return true;
  }
  function deshacer() { const x = pila.pop(); b[x.de] = x.p; b[x.a] = x.q; suma = x.suma; k1 = x.k1; k2 = x.k2; turno ^= 8; }
  /* Posición repetida: pierde quien ha dado jaque en todo el ciclo; si no, tablas */
  function repetida(ply) {
    let mio = true, suyo = true;                                     // «suyo»: el rival de quien mueve
    for (let i = pila.length - 1, n = 1; i >= 0; i--, n++) {
      const x = pila[i];
      if (x.q) return null;
      if (n % 2) suyo = suyo && x.jaque; else mio = mio && x.jaque;
      if (n % 2 === 0 && x.k1 === k1 && x.k2 === k2) return suyo && !mio ? MATE - ply - 200 : mio && !suyo ? -MATE + ply + 200 : 0;
    }
    return null;
  }
  const brutas = [];
  function generar(capturas) {
    const l = [];
    for (let i = 0; i < 90; i++) {
      const p = b[i]; if (!p || (p & 8) !== turno) continue;
      brutas.length = 0; N.destinosBrutos(b, i, brutas);
      for (const x of brutas) if (!capturas || b[x]) l.push(i * 90 + x);
    }
    return l;
  }
  function ordenar(l, tabla, ply) {
    const as = asesinas[ply] || 0, n = l.length, o = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const m = l[i], de = (m / 90) | 0, q = b[m % 90];
      o[i] = m === tabla ? 1e9 : q ? 1e7 + BASE[q & 7] * 10 - BASE[b[de] & 7] + (q & 7 ? 0 : 0) : m === as ? 9e6 : Math.min(historia[m], 8e6);
    }
    for (let i = 1; i < n; i++) { const x = o[i], m = l[i]; let j = i - 1; while (j >= 0 && o[j] < x) { o[j + 1] = o[j]; l[j + 1] = l[j]; j--; } o[j + 1] = x; l[j + 1] = m; }
    return l;
  }
  const evaluar = () => (turno ? -suma : suma) + 5;
  function tranquila(alfa, beta, ply, tope) {
    if ((++nodos & 1023) === 0 && Date.now() > fin) parar = true;
    if (parar) return 0;
    const jaque = pila.length && pila[pila.length - 1].jaque;
    if (!jaque || tope <= 0) { const v = evaluar(); if (v >= beta) return v; if (v > alfa) alfa = v; if (tope <= 0) return alfa; }
    let alguna = false;
    for (const m of ordenar(generar(!jaque), 0, ply)) {
      if (!hacer((m / 90) | 0, m % 90)) continue;
      alguna = true;
      const v = -tranquila(-beta, -alfa, ply + 1, tope - 1);
      deshacer();
      if (parar) return 0;
      if (v > alfa) { alfa = v; if (v >= beta) return v; }
    }
    if (jaque && !alguna) return -MATE + ply;
    return alfa;
  }
  function buscar(prof, alfa, beta, ply, nula = true) {
    if (ply) { const r = repetida(ply); if (r != null) return r; }
    const jaque = pila.length ? pila[pila.length - 1].jaque : N.enJaque(b, turno);
    if (jaque && ply < 30) prof++;
    if (prof <= 0) return tranquila(alfa, beta, ply, 8);
    if ((++nodos & 1023) === 0 && Date.now() > fin) parar = true;
    if (parar) return 0;
    const ix = k1 & (TAM - 1); let tabla = 0;
    if (tk[ix] === k2 && tb[ix]) {
      tabla = tm[ix];
      if (ply && tp[ix] >= prof) { const v = tv[ix]; if (Math.abs(v) < MATE - 1000 && (tb[ix] === 1 || (tb[ix] === 2 && v >= beta) || (tb[ix] === 3 && v <= alfa))) return v; }
    }
    // Jugada nula: si aun pasando el turno se va ganando, no hace falta mirar más
    if (nula && !jaque && ply && prof >= 3 && evaluar() >= beta && b.some(p => p && (p & 8) === turno && (p & 7) >= H && (p & 7) <= C)) {
      pila.push({ q: 1, jaque: false, k1, k2, suma, de: 0, a: 0, p: 0 }); turno ^= 8; k1 ^= T1; k2 ^= T2;
      const v = -buscar(prof - 3, -beta, -beta + 1, ply + 1, false);
      const x = pila.pop(); turno ^= 8; k1 = x.k1; k2 = x.k2;
      if (parar) return 0;
      if (v >= beta) return beta;
    }
    let mejor = -MATE * 2, jug = 0, tipo = 3, n = 0;
    for (const m of ordenar(generar(false), tabla, ply)) {
      const de = (m / 90) | 0, a = m % 90, cap = b[a];
      if (!hacer(de, a)) continue;
      n++;
      const da = pila[pila.length - 1].jaque; let v;
      if (n === 1) v = -buscar(prof - 1, -beta, -alfa, ply + 1);
      else {
        const red = prof >= 3 && n > 4 && !cap && !jaque && !da ? (n > 14 ? 2 : 1) : 0;
        v = -buscar(prof - 1 - red, -alfa - 1, -alfa, ply + 1);
        if (v > alfa && (red || v < beta)) v = -buscar(prof - 1, -beta, -alfa, ply + 1);
      }
      deshacer();
      if (parar) return 0;
      if (v > mejor) { mejor = v; jug = m; if (v > alfa) { alfa = v; tipo = 1; if (v >= beta) { tipo = 2; if (!cap) { asesinas[ply] = m; historia[m] += prof * prof; } break; } } }
    }
    if (!n) return -MATE + ply;                                      // sin jugadas se pierde, haya jaque o no
    tk[ix] = k2; tv[ix] = Math.max(-32000, Math.min(32000, mejor)); tp[ix] = prof; tb[ix] = tipo; tm[ix] = jug;
    return mejor;
  }
  const texto = m => N.nombre((m / 90) | 0) + N.nombre(m % 90);

  /* Mejor jugada con un tiempo máximo (ms) y una profundidad máxima */
  function pensar({ fen, jugadas = [], ms = 1000, prof = 40 }) {
    cargar(fen, jugadas); nodos = 0; parar = false; fin = Date.now() + ms;
    let r = null;
    for (let p = 1; p <= prof; p++) {
      const x = raiz(p);
      if (x) r = { ...x, prof: p };
      if (parar || !r || Math.abs(r.valor) > MATE - 1000) break;
    }
    return r && { jugada: texto(r.m), valor: r.valor, prof: r.prof, nodos };
  }
  let ordenRaiz = 0;
  function raiz(prof) {
    let alfa = -MATE * 2, mejor = null; if (prof === 1) ordenRaiz = 0;
    for (const m of ordenar(generar(false), ordenRaiz, 0)) {
      if (!hacer((m / 90) | 0, m % 90)) continue;
      let v = mejor ? -buscar(prof - 1, -alfa - 1, -alfa, 1) : -buscar(prof - 1, -MATE * 2, -alfa, 1);
      if (mejor && v > alfa && !parar) v = -buscar(prof - 1, -MATE * 2, -alfa, 1);
      deshacer();
      if (parar) break;
      if (!mejor || v > alfa) { alfa = v; mejor = { m, valor: v }; }
    }
    if (mejor) ordenRaiz = mejor.m;
    return mejor;
  }
  /* Valor exacto de todas las jugadas a poca profundidad (niveles bajos) */
  function valorar({ fen, jugadas = [], prof = 2, ms = 4000 }) {
    cargar(fen, jugadas); nodos = 0; parar = false; fin = Date.now() + ms;
    const r = [];
    for (const m of generar(false)) {
      if (!hacer((m / 90) | 0, m % 90)) continue;
      const v = -buscar(prof - 1, -MATE * 2, MATE * 2, 1); deshacer();
      if (parar) break;
      r.push({ jugada: texto(m), valor: v });
    }
    return r.sort((x, y) => y.valor - x.valor);
  }
  /* Elige según el nivel: entre las jugadas que no pierden más de «margen» respecto a la mejor */
  function elegir({ fen, jugadas, nivel }) {
    if (nivel.margen) {
      const l = valorar({ fen, jugadas, prof: nivel.prof });
      if (l.length) {
        if (l[0].valor > MATE - 1000) return l[0];
        const buenas = l.filter(x => x.valor >= l[0].valor - nivel.margen);
        return buenas[Math.floor(Math.random() * buenas.length)];
      }
    }
    return pensar({ fen, jugadas, ms: nivel.ms || 1000, prof: nivel.prof || 40 });
  }

  /* ---------- Mates dando jaque en todas las jugadas ---------- */
  function defensas() { const l = []; for (const m of generar(false)) if (hacer((m / 90) | 0, m % 90)) { deshacer(); l.push(m); } return l; }
  /* ¿Hay mate en «n» o menos? Devuelve las primeras jugadas que lo consiguen (solo la primera si «una») */
  function atacar(n, una) {
    const sale = [];
    if (fin && Date.now() > fin) { parar = true; return sale; }
    for (const m of generar(false)) {
      if (!hacer((m / 90) | 0, m % 90)) continue;
      const ok = pila[pila.length - 1].jaque && resiste(n) === false;
      deshacer();
      if (ok) { sale.push(m); if (una) break; }
      if (parar) break;
    }
    return sale;
  }
  /* Tras un jaque: ¿puede el defensor evitar el mate en las n-1 jugadas que quedan? */
  function resiste(n) {
    const d = defensas();
    if (!d.length) return false;
    if (n <= 1) return true;
    for (const m of d) { hacer((m / 90) | 0, m % 90); const hay = atacar(n - 1, true).length; deshacer(); if (!hay) return true; }
    return false;
  }
  /* Mate más corto (hasta «max»): { n, jugadas } o null */
  function mates({ fen, jugadas = [], max = 3, ms = 0 }) {
    cargar(fen, jugadas); parar = false; fin = ms ? Date.now() + ms : 0;
    for (let n = 1; n <= max; n++) { const l = atacar(n, false); if (parar) return null; if (l.length) return { n, jugadas: l.map(texto) }; }
    return null;
  }
  /* Respuesta que más alarga el mate */
  function defender({ fen, max = 3 }) {
    cargar(fen); parar = false; fin = 0;
    let mejor = null;
    for (const m of defensas()) { hacer((m / 90) | 0, m % 90); let n = 1; while (n <= max && !atacar(n, true).length) n++; deshacer(); if (!mejor || n > mejor.n) mejor = { n, jugada: texto(m) }; }
    return mejor && mejor.jugada;
  }
  return { pensar, valorar, elegir, mates, defender, MATE };
}

/* En la página: el motor en un Web Worker, creado a partir de estas mismas funciones (también vale al abrir la página como archivo).
   Si el navegador no lo permite, se calcula en la propia página. */
if (typeof document !== "undefined") {
  window.MotorCliente = (function () {
    let w = null, local = null, n = 0; const espera = new Map();
    function arrancar() {
      if (w || local) return;
      try {
        const codigo = `const N=(${fabricaNucleo})();const M=(${fabricaMotor})(N);onmessage=e=>{const{id,f,x}=e.data;let r=null;try{r=M[f](x)}catch(_){}postMessage({id,r})};`;
        w = new Worker(URL.createObjectURL(new Blob([codigo], { type: "text/javascript" })));
        w.onmessage = e => { const x = espera.get(e.data.id); espera.delete(e.data.id); if (x) x.ok(e.data.r); };
        w.onerror = () => { w = null; local = fabricaMotor(N); for (const [, x] of espera) x.ok(local[x.f](x.x)); espera.clear(); };
      } catch (e) { w = null; local = fabricaMotor(N); }
    }
    const pedir = f => x => new Promise(ok => {
      arrancar();
      if (local) { setTimeout(() => ok(local[f](x)), 20); return; }
      const id = ++n; espera.set(id, { ok, f, x }); w.postMessage({ id, f, x });
    });
    return { pensar: pedir("pensar"), elegir: pedir("elegir"), mates: pedir("mates"), defender: pedir("defender"),
      cancelar() { if (w && espera.size) { w.terminate(); w = null; for (const [, x] of espera) x.ok(null); espera.clear(); } } };
  })();
}
if (typeof module !== "undefined") module.exports = { fabricaMotor };
