/* Las fichas: nombres, explicación de cada una y todos los juegos de fichas, dibujados con SVG. */
(function () {
  /* Tipos en el orden de nucleo.js: 1 general … 7 soldado. En «car», [rojas, negras] */
  const TIPOS = [null,
    { id: "general", nombre: "General", el: "El general", trad: "帥將", simp: "帅将", pinyin: ["shuài", "jiàng"], letra: "K", valor: "—",
      mueve: "Un paso en horizontal o vertical, sin salir del palacio.", ojo: "Los dos generales no pueden quedar cara a cara en la misma columna sin nada en medio.",
      truco: "帥 es «comandante» y 將, «general». Solo hay uno por bando y empieza en el centro del palacio." },
    { id: "consejero", nombre: "Consejero", el: "El consejero", trad: "仕士", simp: "仕士", pinyin: ["shì", "shì"], letra: "A", valor: "2",
      mueve: "Un paso en diagonal, sin salir del palacio.", ojo: "Solo puede pisar cinco puntos: el centro y las esquinas del palacio.",
      truco: "Busca 士: una cruz sobre una raya más corta. En rojo lleva delante una persona, 亻." },
    { id: "elefante", nombre: "Elefante", el: "El elefante", trad: "相象", simp: "相象", pinyin: ["xiàng", "xiàng"], letra: "E", valor: "2",
      mueve: "Exactamente dos pasos en diagonal. No cruza el río.", ojo: "No salta: si hay una ficha en el punto intermedio (el «ojo»), no puede pasar.",
      truco: "象 significa «elefante». El rojo, 相, significa «ministro», pero se pronuncia igual y se mueve igual." },
    { id: "caballo", nombre: "Caballo", el: "El caballo", trad: "傌馬", simp: "马马", pinyin: ["mǎ", "mǎ"], letra: "H", valor: "4",
      mueve: "Un paso recto y otro en diagonal hacia fuera, en forma de L.", ojo: "No salta: si tiene una ficha pegada en el paso recto (la «pata»), no puede ir hacia ese lado.",
      truco: "馬 es el dibujo de un caballo: la crin a un lado y las cuatro patas abajo." },
    { id: "carro", nombre: "Carro", el: "El carro", trad: "俥車", simp: "车车", pinyin: ["jū", "jū"], letra: "R", valor: "9",
      mueve: "Los pasos que quiera en horizontal o vertical, como la torre del ajedrez.", ojo: "Es la ficha más fuerte. Sácalo pronto.",
      truco: "車 es un carro visto desde arriba: la caja en el centro, el eje y una rueda en cada extremo." },
    { id: "canon", nombre: "Cañón", el: "El cañón", trad: "炮砲", simp: "炮炮", pinyin: ["pào", "pào"], letra: "C", valor: "4,5",
      mueve: "Se mueve como el carro, pero captura saltando por encima de una ficha.", ojo: "Para capturar tiene que haber exactamente una ficha en medio, propia o rival.",
      truco: "El rojo lleva a la izquierda fuego, 火; el negro, piedra, 石: fuego y piedras que se lanzan." },
    { id: "soldado", nombre: "Soldado", el: "El soldado", trad: "兵卒", simp: "兵卒", pinyin: ["bīng", "zú"], letra: "P", valor: "1 (2 al cruzar el río)",
      mueve: "Un paso hacia delante. Al cruzar el río, también hacia los lados.", ojo: "Nunca retrocede. Captura igual que se mueve, no en diagonal.",
      truco: "Son cinco por bando, en primera línea. 兵 tiene dos «patas» abajo; 卒 acaba en una cruz." }];
  const info = p => TIPOS[p & 7];
  const lado = p => (p & 8 ? 1 : 0);
  const caracter = (p, guion = "trad") => info(p)[guion][lado(p)];
  const nombreFicha = p => `${info(p).nombre} ${p & 8 ? "negro" : "rojo"}`;

  /* Siluetas propias en un cuadro de 100 × 100. «c» color de la figura, «f» color del fondo (para los huecos). El caballo es de DejaVu Sans. */
  const DIBUJOS = [null,
    (c, f) => `<path fill="${c}" d="M18 70 10 32 32 48 50 18 68 48 90 32 82 70Z"/><rect fill="${c}" x="18" y="75" width="64" height="12" rx="3"/><g fill="${c}"><circle cx="10" cy="28" r="6"/><circle cx="50" cy="14" r="7"/><circle cx="90" cy="28" r="6"/></g><circle cx="50" cy="56" r="6" fill="${f}"/>`,
    (c, f) => `<path fill="${c}" d="M33 34V22q17-14 34 0v12Z"/><rect fill="${c}" x="4" y="28" width="92" height="9" rx="4.5"/><path fill="${c}" d="M36 41h28v8a14 14 0 0 1-28 0Z"/><path fill="${c}" d="M14 94q2-28 28-29l8 9 8-9q26 1 28 29Z"/><path d="M50 78v16" stroke="${f}" stroke-width="5"/>`,
    (c, f) => `<path fill="${c}" d="M36 26q34-10 50 10 6 9 5 24l-1 28H76V68q-10 5-22 2v18H40V64q-6-2-9-7-6 3-8 1 1 14-1 21-2 8-10 8-6 0-9-5l5-4q5 4 6-3 1-9-1-22-2-24 25-27Z"/><path d="M43 33q13 5 9 17-3 8-10 5" fill="none" stroke="${f}" stroke-width="4.5" stroke-linecap="round"/><circle cx="25" cy="42" r="3.4" fill="${f}"/><path d="M89 44q8 4 6 20" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M24 60q-1 8-9 9" fill="none" stroke="${f}" stroke-width="3.5" stroke-linecap="round"/>`,
    c => `<g transform="translate(50 50)"><path fill="${c}" d="${CARACTERES["♞"]}"/></g>`,
    (c, f) => `<path fill="${c}" d="M14 30Q50-6 86 30Z"/><path stroke="${c}" stroke-width="6" d="M30 28v24M70 28v24"/><path fill="${c}" d="M16 48h68l-6 18H22Z"/><circle cx="50" cy="70" r="25" fill="${c}"/><circle cx="50" cy="70" r="17" fill="${f}"/><path stroke="${c}" stroke-width="5" d="M50 50v40M30 70h40M36 56l28 28M64 56 36 84"/><circle cx="50" cy="70" r="6" fill="${c}"/>`,
    (c, f) => `<g transform="rotate(-24 42 50)"><path fill="${c}" d="M12 36q-8 13 0 26l74-4V40Z"/><rect fill="${c}" x="82" y="35" width="11" height="28" rx="3"/><circle cx="7" cy="49" r="6" fill="${c}"/><path stroke="${f}" stroke-width="4" d="M64 40v18"/></g><path stroke="${c}" stroke-width="9" stroke-linecap="round" d="M40 68 10 88"/><circle cx="48" cy="70" r="21" fill="${c}"/><circle cx="48" cy="70" r="13.5" fill="${f}"/><path stroke="${c}" stroke-width="4.5" d="M48 54v32M32 70h32"/><circle cx="48" cy="70" r="5" fill="${c}"/>`,
    (c, f) => `<path fill="${c}" d="M16 30 42 6l26 24Z"/><path fill="${c}" d="M29 34h26v5a13 13 0 0 1-26 0Z"/><path fill="${c}" d="M16 94l5-34q3-7 21-7t21 7l5 34Z"/><path stroke="${c}" stroke-width="8" stroke-linecap="round" d="M58 62 80 56"/><path stroke="${c}" stroke-width="6" d="M82 24v70"/><path fill="${c}" d="M82 2 91 26H73Z"/><circle cx="42" cy="73" r="9" fill="${f}"/>`];

  const JUEGOS = [
    { id: "doble", nombre: "Dibujo y carácter", nota: "Para empezar: ves qué ficha es y te vas quedando con su símbolo" },
    { id: "progresivo", nombre: "Progresivo", nota: "El dibujo desaparece en las fichas que ya reconoces en «Aprende las fichas»" },
    { id: "dibujo", nombre: "Solo dibujo", nota: "Sin caracteres chinos: para jugar desde el primer minuto" },
    { id: "guia", nombre: "Carácter con guía", nota: "Las marcas del borde recuerdan cómo se mueve cada ficha" },
    { id: "letra", nombre: "Letras", nota: "Las iniciales de la notación internacional: K, A, E, H, R, C y P" },
    { id: "tradicional", nombre: "Tradicional", nota: "Los caracteres de los juegos clásicos, distintos en cada bando" },
    { id: "simplificado", nombre: "Simplificado", nota: "Los caracteres que se usan hoy en China continental" }];
  const ESTILOS = [{ id: "madera", nombre: "Madera" }, { id: "color", nombre: "Color pleno" }];
  const COLORES = {
    madera: [{ disco: "#f8e6bf", borde: "#b3221b", tinta: "#b3221b" }, { disco: "#f8e6bf", borde: "#1f1a17", tinta: "#1f1a17" }],
    color: [{ disco: "#b3221b", borde: "#f8e6bf", tinta: "#fff3d9" }, { disco: "#221d1b", borde: "#f8e6bf", tinta: "#fff3d9" }] };

  const car = (ch, tam, color, y = 0, x = 0) => `<path fill="${color}" transform="translate(${x} ${y}) scale(${tam / 100})" d="${CARACTERES[ch]}"/>`;
  const dib = (t, tam, c, f, y = 0) => `<g transform="translate(${-tam / 2} ${y - tam / 2}) scale(${tam / 100})">${DIBUJOS[t](c, f)}</g>`;
  /* Marcas de movimiento alrededor del carácter */
  function guia(t, c, negras) {
    const giro = (ang, x) => ang.map(a => `<g transform="rotate(${a})">${x}</g>`).join("");
    const punta = `<path fill="${c}" d="M0-41 5-33H-5Z"/>`, pt = y => `<circle cy="${y}" r="2.8" fill="${c}"/>`;
    const R = [0, 90, 180, 270], D = [45, 135, 225, 315];
    return [null, () => giro(R, pt(-37)), () => giro(D, pt(-37)), () => giro(D, pt(-39) + pt(-32)),
      () => giro([27, 63, 117, 153, 207, 243, 297, 333], pt(-37.5)),
      () => giro(R, punta), () => giro(R, `<path fill="${c}" d="M0-42 5-35H-5Z"/><path stroke="${c}" stroke-width="2.6" d="M-6-31.5H6"/>`),
      () => giro([negras ? 180 : 0], punta) + giro([90, 270], `<circle cy="-37" r="2.4" fill="none" stroke="${c}" stroke-width="1.6"/>`)][t]();
  }
  /* Contenido SVG de una ficha, centrado en 0,0 y con radio 46 */
  function svg(p, { juego = "doble", estilo = "madera" } = {}) {
    const t = p & 7, n = lado(p), k = (COLORES[estilo] || COLORES.madera)[n], ch = caracter(p);
    if (juego === "progresivo") juego = window.Datos && Datos.dominada(p) ? "tradicional" : "doble";
    let x = `<circle cy="3" r="46" fill="#0006"/><circle r="46" fill="${k.disco}"/><circle r="42" fill="none" stroke="${k.borde}" stroke-width="3"/>`;
    if (juego === "doble") x += dib(t, 48, k.tinta, k.disco, -9) + car(ch, 21, k.tinta, 28);
    else if (juego === "dibujo") x += dib(t, 58, k.tinta, k.disco);
    else if (juego === "guia") x += car(ch, 44, k.tinta) + guia(t, k.tinta, n);
    else if (juego === "letra") x += `<text text-anchor="middle" y="18" font-size="52" font-weight="800" font-family="system-ui,Arial,sans-serif" fill="${k.tinta}">${info(p).letra}</text>`;
    else x += car(caracter(p, juego === "simplificado" ? "simp" : "trad"), 58, k.tinta);
    return x;
  }
  const imagen = (p, op, clase = "") => `<svg class="ficha-img ${clase}" viewBox="-48 -48 96 98" role="img" aria-label="${nombreFicha(p)}">${svg(p, op)}</svg>`;
  window.Fichas = { TIPOS, JUEGOS, ESTILOS, info, caracter, nombreFicha, svg, imagen };
})();
