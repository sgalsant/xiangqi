/* Quién piensa: Fairy-Stockfish si está instalado y el navegador deja usar varios hilos; si no, el motor propio (js/motor.js).
 * Fairy-Stockfish necesita: 1) sus archivos en js/motor/ (npm run build las copia) y
 * 2) que el servidor envíe las cabeceras COOP y COEP (archivo _headers en Cloudflare; GitHub Pages no puede). */
(function () {
  /* Sus filas van de 1 a 10 y las nuestras, de 0 a 9 */
  const aFairy = u => u[0] + (+u[1] + 1) + u[2] + (+u[3] + 1);
  const deFairy = u => { const m = /^([a-i])(\d+)([a-i])(\d+)/.exec(u || ""); return m ? m[1] + (m[2] - 1) + m[3] + (m[4] - 1) : null; };
  let motor = null, cola = Promise.resolve(), oir = null, estado = "propio";
  function hasta(orden, fin, plazo, alLeer) {
    return new Promise((ok, no) => {
      const t = setTimeout(() => { oir = null; no(new Error("sin respuesta")); }, plazo);
      oir = l => { if (alLeer) alLeer(l); if (l.startsWith(fin)) { clearTimeout(t); oir = null; ok(l); } };
      motor.postMessage(orden);
    });
  }
  const listo = (async () => {
    if (!window.crossOriginIsolated || typeof SharedArrayBuffer === "undefined" || !location.protocol.startsWith("http")) return false;
    try {
      const r = await fetch("js/motor/stockfish.js", { cache: "no-cache" }); if (!r.ok || !/javascript/.test(r.headers.get("content-type") || "")) return false;
      await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/motor/stockfish.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
      motor = await window.Stockfish(); motor.addMessageListener(l => { if (oir) oir(String(l)); });
      await hasta("uci", "uciok", 20000);
      motor.postMessage("setoption name UCI_Variant value xiangqi");
      motor.postMessage("setoption name Threads value " + Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 2)));
      await hasta("isready", "readyok", 20000);
      estado = "fairy"; return true;
    } catch (e) { motor = null; return false; }
  })();
  /* Devuelve { jugada, valor (centésimas de soldado, para quien mueve), mate, prof } */
  async function conFairy(fen, jugadas, ms) {
    let valor = 0, mate = null, prof = 0;
    motor.postMessage(`position fen ${fen}${jugadas.length ? " moves " + jugadas.map(aFairy).join(" ") : ""}`);
    const fin = await hasta("go movetime " + ms, "bestmove", ms + 15000, l => {
      const m = /^info .*\bdepth (\d+).*\bscore (cp|mate) (-?\d+)/.exec(l); if (!m) return;
      prof = +m[1]; mate = m[2] === "mate" ? +m[3] : null; valor = mate == null ? +m[3] : Math.sign(mate || -1) * 29000;
    });
    return { jugada: deFairy(fin.split(" ")[1]), valor, mate, prof };
  }
  async function pensar({ fen = N.INICIAL, jugadas = [], ms = 1000 }) {
    await listo;
    if (motor) {
      const turno = cola.then(() => conFairy(fen, jugadas, ms)); cola = turno.catch(() => {});
      try { const r = await turno; if (r.jugada) return r; } catch (e) { motor = null; estado = "propio"; }
    }
    const r = await MotorCliente.pensar({ fen, jugadas, ms });
    if (r && Math.abs(r.valor) > 28000) r.mate = Math.sign(r.valor) * Math.ceil((30000 - Math.abs(r.valor)) / 2);
    return r;
  }
  /* Texto de una valoración, vista desde las rojas */
  function texto(r, turno) {
    if (!r) return "";
    const s = turno ? -1 : 1;
    if (r.mate != null) return `Mate ${s * r.mate > 0 ? "de las rojas" : "de las negras"} en ${Math.abs(r.mate) || 1}`;
    const v = s * r.valor / 100;
    return Math.abs(v) < .5 ? "Igualado" : `Ventaja ${v > 0 ? "roja" : "negra"} de ${Math.abs(v).toFixed(1).replace(".", ",")}`;
  }
  window.Analista = { pensar, texto, listo, nombre: () => (estado === "fairy" ? "Fairy-Stockfish" : "motor propio") };
})();
