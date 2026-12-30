/* Barra de valoración: quién va mejor en la posición, en valor de soldados. A la izquierda las rojas y a la derecha las negras. */
(function () {
  const { el } = UI, memoria = new Map();
  class Barra {
    constructor(zona) {
      this.zona = zona; this.turno = 0;
      this.roja = el("span", { class: "parte" }); this.texto = el("b", {});
      this.nodo = el("button", { class: "valoracion", onclick: () => Barra.explicar() }, this.roja, el("i"), this.texto);
      zona.prepend(this.nodo); this.pintar(0, "…");
    }
    mostrar(si) { this.nodo.hidden = !si; this.zona.classList.toggle("con-barra", si); if (!si) this.turno++; }
    get visible() { return !this.nodo.hidden; }
    pintar(v, texto) {
      this.roja.style.width = Math.max(3, Math.min(97, 100 / (1 + Math.exp(-v / 300)))) + "%"; this.texto.textContent = texto;
      this.nodo.setAttribute("aria-label", `Valoración: ${texto}. Toca para saber qué significa`);
    }
    /* Valora la posición. final: resultado si la partida ha terminado ({ gana }) */
    async valorar({ fen = N.INICIAL, jugadas = [], final = null, espera = 200 }) {
      const n = ++this.turno; if (!this.visible) return;
      const j = new N.Juego(fen); for (const u of jugadas) j.mover(N.punto(u.slice(0, 2)), N.punto(u.slice(2)));
      const f = final || (j.general(0) >= 0 && j.general(8) >= 0 && !j.enJaque(j.turno ^ 8) ? j.final() : { nula: true });
      if (f) return f.nula ? this.pintar(0, "Sin valorar") : this.pintar(f.gana == null ? 0 : f.gana ? -9999 : 9999, f.gana == null ? "Tablas" : f.gana ? "Ganan las negras" : "Ganan las rojas");
      const clave = j.fen(); let r = memoria.get(clave);
      if (!r) {
        await new Promise(ok => setTimeout(ok, espera)); if (n !== this.turno) return;
        r = await Analista.pensar({ fen, jugadas, ms: 500 }); if (!r) return;
        if (memoria.size > 400) memoria.clear(); memoria.set(clave, r);
      }
      if (n !== this.turno) return;
      const s = j.turno ? -1 : 1, v = s * r.valor / 100;
      if (r.mate != null) return this.pintar(s * r.mate > 0 ? 9999 : -9999, `${s * r.mate > 0 ? "Rojas" : "Negras"}: mate en ${Math.abs(r.mate) || 1}`);
      this.pintar(v * 100, Math.abs(v) < .3 ? "Igualado" : `${v > 0 ? "Rojas" : "Negras"} +${Math.abs(v).toFixed(1).replace(".", ",")}`);
    }
    static explicar() {
      UI.modal({ titulo: "Barra de valoración", contenido: `<p>Indica quién va mejor según el motor. Cuanto más rojo, mejor están las rojas.</p><p>El número se mide en soldados: <b>+1</b> es más o menos un soldado de ventaja; <b>+4</b>, un caballo; <b>+9</b>, un carro. «Mate en 3» significa que ese bando puede forzar el mate en 3 jugadas.</p><p class="nota">Cuenta también la posición, no solo las fichas: con las mismas en el tablero se puede ir ganando. Es una estimación rápida y puede cambiar al avanzar la partida.</p>`.replace(/<\/p><p/g, "</p><br><p") });
    }
    /* Botón para mostrarla u ocultarla. ajuste: nombre con el que se recuerda la elección */
    boton(ajuste, alMostrar) {
      const b = el("button", { class: "btn peq", "aria-pressed": String(!!Datos.aj[ajuste]), onclick: () => { Datos.ajustar({ [ajuste]: !Datos.aj[ajuste] }); b.setAttribute("aria-pressed", String(Datos.aj[ajuste])); this.mostrar(Datos.aj[ajuste]); if (Datos.aj[ajuste]) alMostrar(); } }, "Valoración");
      this.mostrar(!!Datos.aj[ajuste]); return b;
    }
  }
  window.Barra = Barra;
})();
