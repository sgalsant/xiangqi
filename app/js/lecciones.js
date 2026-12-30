/* Tutorial (contenido propio). Siempre se juega con rojas y el rival no mueve.
 * Posiciones: «Ra0 pe6» = carro rojo en a0 y soldado negro en e6. Letras: K general, A consejero, E elefante, H caballo, R carro, C cañón, P soldado;
 * mayúscula, rojas; minúscula, negras. Puntos: columna a-i y fila 0-9 desde las rojas.
 * Pasos: ver (leer) · tocar (sol: puntos válidos) · estrellas (metas) · capturar (todas las negras menos el general)
 *        jugada (sol, o cond: jaque | mate | ahogado | legal) · serie (sol en orden). pieza: única ficha que se puede mover. */
(function () {
  window.pos = (t, negras) => { const b = new Int8Array(90), T = { K: 1, A: 2, E: 3, H: 4, R: 5, C: 6, P: 7 }; for (const x of t.split(/\s+/).filter(Boolean)) b[N.punto(x.slice(1))] = T[x[0].toUpperCase()] | (x[0] === x[0].toLowerCase() ? 8 : 0); return N.escribirFen(b, negras ? 8 : 0); };
  const F = (color, ...l) => l.map(x => ({ de: x.slice(0, 2), a: x.slice(2), color })), M = (color, ...l) => l.map(i => ({ i, color }));
  const INI = N.INICIAL;
  window.LECCIONES = [
    { id: "tablero", p: 0, titulo: "El tablero", sub: "Intersecciones, río y palacio", pasos: [
      { tipo: "ver", fen: INI, t: "Así empieza una partida. Primera sorpresa: las fichas no van en las casillas, sino en los cruces de las líneas. Hay 9 columnas y 10 filas, 90 puntos en total. Empiezan las rojas." },
      { tipo: "ver", fen: pos(""), t: "En el centro está el río. Lleva escrito 楚河 y 漢界: el río de Chu y la frontera de Han, dos reinos enfrentados. Dos fichas cambian al llegar aquí: el soldado mejora y el elefante no puede pasar.", senales: M("azul", "a5", "c5", "e5", "g5", "i5", "a4", "c4", "e4", "g4", "i4") },
      { tipo: "ver", fen: pos("Ke0 Ad0 Af0 ke9 ad9 af9"), t: "Los cuadros con un aspa son los palacios. El general y sus dos consejeros viven dentro y no salen nunca." },
      { tipo: "tocar", fen: pos("Kd0 kf9"), t: "Toca el punto central del palacio rojo, donde se cruzan las diagonales.", sol: ["e1"], mal: "Busca el centro del aspa de abajo." },
      { tipo: "tocar", fen: INI, t: "Los números del borde nombran las columnas. Cada bando cuenta desde su derecha, así que para las rojas la columna 1 es la de la derecha. Toca el cañón rojo de la columna 2.", sol: ["h2"], mal: "Cuenta desde la derecha: 1, 2… El cañón está dos filas por delante de la última." }] },
    { id: "carro", p: 5, titulo: "El carro 車", sub: "Como la torre del ajedrez", pasos: [
      { tipo: "ver", fen: pos("Re4"), t: "El carro avanza en línea recta, en horizontal o vertical, todos los puntos que quiera. Si vienes del ajedrez, es exactamente la torre.", flechas: F("verde", "e4e9", "e4e0", "e4a4", "e4i4") },
      { tipo: "estrellas", fen: pos("Ra0"), t: "Lleva el carro a las dos estrellas. Se puede en dos jugadas.", metas: ["a7", "g7"] },
      { tipo: "capturar", fen: pos("Ra0 pa6 hf6 cf2"), t: "Captura las tres fichas negras: basta con ir a su punto. Empieza por la que tengas a tiro." }] },
    { id: "canon", p: 6, titulo: "El cañón 炮", sub: "Dispara por encima de otra ficha", pasos: [
      { tipo: "ver", fen: pos("Ce2"), t: "El cañón se mueve igual que el carro. Lo especial es cómo captura, y no hay nada parecido en el ajedrez occidental.", flechas: F("verde", "e2e9", "e2e0", "e2a2", "e2i2") },
      { tipo: "ver", fen: pos("Ce2 Pe5 he8"), t: "Para capturar tiene que saltar por encima de una ficha, y solo una. Esa ficha en medio se llama pantalla y puede ser de cualquiera de los dos bandos.", flechas: F("rojo", "e2e8"), senales: M("amarillo", "e5") },
      { tipo: "jugada", fen: pos("Cb2 pb6 hb9 ph6"), t: "Dispara: captura el caballo usando el soldado negro como pantalla.", sol: ["b2b9"], mal: "Salta por encima del soldado y cae sobre el caballo." },
      { tipo: "tocar", fen: pos("Ce1 Pe3 pe6 re9 Pb1 ha1 ci1"), t: "Dos de estas cuatro fichas negras están al alcance del cañón. Toca una de ellas.", sol: ["a1", "e6"], mal: "Tiene que haber exactamente una ficha en medio.", ok: "Entre el cañón y esa ficha hay una sola pantalla." },
      { tipo: "serie", fen: pos("Ch0 pe4 re8"), t: "Aquí no tienes nada en la columna. Primero lleva el cañón a la columna del centro y después captura el carro.", sol: ["h0e0", "e0e8"], mal: "Primero en horizontal hasta la columna central; luego, el disparo." }] },
    { id: "caballo", p: 4, titulo: "El caballo 馬", sub: "Cuidado con la pata", pasos: [
      { tipo: "ver", fen: pos("He4"), t: "El caballo da un paso recto y otro en diagonal hacia fuera: la misma L del ajedrez.", senales: M("verde", "d6", "f6", "g5", "g3", "f2", "d2", "c3", "c5") },
      { tipo: "ver", fen: pos("He4 pe5"), t: "Pero aquí no salta. Si tiene una ficha pegada en el paso recto, esa pata queda bloqueada y pierde los dos puntos de ese lado.", senales: [...M("rojo", "d6", "f6"), ...M("verde", "g5", "g3", "f2", "d2", "c3", "c5"), ...M("amarillo", "e5")] },
      { tipo: "tocar", fen: pos("Hc3 Pd3 pc6 pa2"), t: "¿Qué ficha está bloqueando una pata a este caballo? Tócala.", sol: ["d3"], mal: "Tiene que estar pegada al caballo, en horizontal o en vertical." },
      { tipo: "estrellas", fen: pos("Hb0"), t: "Lleva el caballo hasta las tres estrellas.", metas: ["c2", "d4", "f5"] },
      { tipo: "capturar", fen: pos("Hd4 pd5 pe2 cg3"), t: "Captura las tres fichas negras. Fíjate en qué pata tienes bloqueada." }] },
    { id: "elefante", p: 3, titulo: "El elefante 相", sub: "Defiende y no cruza el río", pasos: [
      { tipo: "ver", fen: pos("Ee2"), t: "El elefante avanza siempre dos puntos justos en diagonal. Los dos bandos escriben caracteres distintos, 相 y 象, pero es la misma ficha.", flechas: F("verde", "e2c4", "e2g4", "e2c0", "e2g0") },
      { tipo: "ver", fen: pos("Ee2 pf3"), t: "Tampoco salta. Si hay una ficha en el punto del medio, el ojo del elefante, no puede ir hacia allí.", flechas: F("rojo", "e2g4"), senales: M("amarillo", "f3") },
      { tipo: "estrellas", fen: pos("Ec0"), t: "No puede cruzar el río, así que solo llega a siete puntos de todo el tablero. Consigue las dos estrellas.", metas: ["e2", "i2"] },
      { tipo: "tocar", fen: pos("Eg4"), t: "Toca un punto al que pueda ir este elefante.", sol: ["e2", "i2"], mal: "Dos en diagonal y sin cruzar el río: solo puede ir hacia atrás." }] },
    { id: "palacio", p: 1, titulo: "General y consejeros", sub: "La vida en el palacio", pasos: [
      { tipo: "ver", fen: pos("Ad0"), t: "El consejero se mueve un paso en diagonal, sobre las líneas del aspa. Protege al general y no sale del palacio.", senales: M("verde", "e1") },
      { tipo: "estrellas", fen: pos("Ad0"), t: "Lleva el consejero a la otra esquina.", metas: ["f2"] },
      { tipo: "ver", fen: pos("Ke1"), t: "El general se mueve un paso, en horizontal o vertical, nunca en diagonal. Si lo pierdes, pierdes la partida.", flechas: F("verde", "e1e2", "e1e0", "e1d1", "e1f1") },
      { tipo: "ver", fen: pos("Ke0 kd9"), t: "Y una regla muy propia de este juego: los dos generales no pueden quedar cara a cara en la misma columna sin ninguna ficha en medio. Aquí el rojo no puede ir a la columna del negro.", flechas: F("rojo", "d9d0"), senales: M("rojo", "d0") },
      { tipo: "jugada", fen: pos("Ke0 kd9"), t: "Mueve tu general a un punto permitido.", cond: "legal" },
      { tipo: "tocar", fen: pos("Ke1 kd9"), t: "El general rojo tiene cuatro puntos alrededor. Toca el único al que no puede ir.", sol: ["d1"], mal: "Mira en qué columna está el general negro.", ok: "Ahí quedarían cara a cara." }] },
    { id: "soldado", p: 7, titulo: "El soldado 兵", sub: "Mejora al cruzar el río", pasos: [
      { tipo: "ver", fen: pos("Pc3 Pg5"), t: "El soldado avanza un paso al frente. Cuando cruza el río puede ir también a los lados. Nunca retrocede.", flechas: F("verde", "c3c4", "g5g6", "g5f5", "g5h5") },
      { tipo: "serie", fen: pos("Pe4"), t: "Cruza el río y luego muévete un punto hacia la izquierda.", sol: ["e4e5", "e5d5"], mal: "Primero un paso al frente y después uno a la izquierda." },
      { tipo: "ver", fen: pos("Pe5 pe6 pd6"), t: "A diferencia del peón del ajedrez, captura igual que se mueve: de frente, y de lado si ya ha cruzado. Nunca en diagonal. Y al llegar a la última fila no se convierte en nada.", flechas: F("verde", "e5e6") },
      { tipo: "capturar", fen: pos("Pd4 pd5 he5 ae6"), t: "Captura las tres fichas negras con el soldado." }] },
    { id: "valor", p: 12, titulo: "Cuánto vale cada ficha", sub: "¿Me compensa este cambio?", pasos: [
      { tipo: "ver", fen: pos("Rb4 Cd4 Hf4 Ph4 Ad0 Ec0"), t: "Para saber si un cambio compensa, cada ficha tiene un valor aproximado: carro 9, cañón 4,5, caballo 4, elefante 2, consejero 2 y soldado 1, que pasa a valer 2 cuando cruza el río. El general no tiene precio." },
      { tipo: "ver", fen: pos("Ra4 ha7 ra9"), t: "Antes de capturar, mira si esa ficha está defendida. Aquí tu carro puede comer el caballo, pero el carro negro te comería después. Ganas 4 y pierdes 9: sales perdiendo 5.", flechas: [...F("verde", "a4a7"), ...F("rojo", "a9a7")] },
      { tipo: "jugada", fen: pos("Rd4 hd7 rd9 hh4"), t: "Hay dos caballos a tiro. Uno está defendido y el otro no. Captura el que sale gratis.", sol: ["d4h4"], mal: "Busca el caballo que nadie defiende: si comes el otro, el carro negro te come el tuyo.", ok: "¡Muy bien! Ganas 4 y no pierdes nada." },
      { tipo: "jugada", fen: pos("Hd4 re6 pe7 pb5"), t: "Tu caballo puede comer un carro defendido o un soldado sin defensa. ¿Qué te compensa más?", sol: ["d4e6"], mal: "Haz la resta: el soldado te da 1. El carro te da 9 y, aunque te coman el caballo, solo pierdes 4.", ok: "¡Eso es! Ganas 9 y pierdes 4: sales ganando 5. Un cambio puede compensar aunque te coman." },
      { tipo: "jugada", fen: pos("Re2 Pd6 he6 pe7"), t: "Dos de tus fichas atacan el caballo, y un soldado lo defiende. Si vas a cambiar, empieza por la ficha que menos vale. Captura.", sol: ["d6e6"], mal: "Si empieza el carro, te lo comen y pierdes 9. Empieza con el soldado.", ok: "¡Perfecto! Si te comen el soldado, tu carro come después. Ganas 4 y 1, y solo pierdes 2." },
      { tipo: "tocar", fen: pos("Ce1 Pe3 re6 re8 Pb1 ha1 ra4"), t: "El cañón puede capturar dos fichas y las dos están defendidas. Toca la que más te conviene.", sol: ["e6"], mal: "Compara: 4 menos 4,5 es perder un poco; 9 menos 4,5 es ganar bastante.", ok: "Ganas 9 y pierdes 4,5." },
      { tipo: "ver", fen: pos("Ra8 Rb7 ke9 re0 Kd1 ch4"), t: "Los valores orientan, pero no mandan: si puedes dar mate, da igual cuántas fichas pierdas. En las partidas y en el repaso puedes activar la barra de valoración, que mide la ventaja en soldados: +4 es más o menos un caballo.", flechas: F("verde", "b7b9") }] },
    { id: "jaque", p: 13, titulo: "El jaque", sub: "Atacar al general y escapar", pasos: [
      { tipo: "ver", fen: pos("Re3 ke9 Kd0"), t: "Atacar al general rival es dar jaque. Quien lo recibe tiene que salir de él en esa misma jugada.", flechas: F("rojo", "e3e9") },
      { tipo: "jugada", fen: pos("Kd0 Hc5 ke9 ad9 af9"), t: "Da jaque con el caballo.", cond: "jaque", pieza: "H" },
      { tipo: "jugada", fen: pos("Kd0 Ch2 ke9 ae8 af9 ee7"), t: "Da jaque con el cañón. Cuenta cuántas fichas hay en medio: tiene que ser una.", cond: "jaque", mal: "En la columna central hay dos fichas delante del general. Prueba por otro lado.", pieza: "C" },
      { tipo: "jugada", fen: pos("Ke0 re6 Ec0 Ad0 kd9"), t: "Tu general está en jaque. Tápalo o apártalo.", cond: "legal" },
      { tipo: "jugada", fen: pos("Ke0 Pe3 Ad0 Af0 ce7 kd9 Ra5"), t: "Este jaque es de cañón, y la pantalla es tu propio soldado. ¿Cómo se escapa? Una forma muy de xiangqi es quitar la pantalla, pero el soldado no puede apartarse aquí. Busca otra.", cond: "legal", mal: "Sigue en jaque. Mueve el general o pon una segunda ficha en medio." }] },
    { id: "mate", p: 9, titulo: "Ganar la partida", sub: "Mate y ahogado", pasos: [
      { tipo: "ver", fen: pos("Ra9 Rb8 ke9 Kd0"), negras: true, t: "Jaque mate: el general está en jaque y no tiene escapatoria. Aquí un carro da jaque y el otro vigila la fila de abajo.", flechas: F("rojo", "a9e9", "b8e8") },
      { tipo: "jugada", fen: pos("Ra5 Rb8 ke9 Kd0"), t: "Hazlo: da mate en una jugada.", cond: "mate" },
      { tipo: "jugada", fen: pos("Ke0 Ra5 kd9 pi6"), t: "El general también ataca a distancia. Aquí tu general controla la columna central. Da mate con el carro.", cond: "mate", mal: "Busca el jaque que no se pueda parar." },
      { tipo: "ver", fen: pos("Pe8 Kf0 kd9"), negras: true, t: "Si a un bando le toca y no puede hacer ninguna jugada legal, pierde, aunque no esté en jaque. En el ajedrez occidental serían tablas; aquí el ahogado es una victoria.", senales: M("rojo", "e9", "d8") },
      { tipo: "jugada", fen: pos("Pe7 Kf0 kd9"), t: "Gana dejando al general negro sin jugadas.", cond: "ahogado", mal: "Quítale todos los puntos a los que puede ir." }] },
    { id: "tablas", p: 2, titulo: "Repeticiones y tablas", sub: "Lo que no se puede hacer", pasos: [
      { tipo: "ver", fen: pos("Re5 kd9 ad8 Ke0"), t: "Está prohibido el jaque perpetuo: dar jaque una y otra vez repitiendo la posición. Quien insiste pierde. En esta aplicación, a la tercera repetición.", flechas: F("rojo", "e5d5") },
      { tipo: "ver", fen: pos("Ra4 hb7 Ke0 kd9"), t: "Tampoco se puede perseguir sin fin una ficha sin defensa. Esta regla tiene muchos matices y en los torneos la decide el árbitro, así que la aplicación no la aplica sola.", flechas: F("rojo", "a4b4") },
      { tipo: "ver", fen: pos("Ke0 Ad0 Ee2 kd9 ae8"), t: "Son tablas si la posición se repite sin que nadie incumpla una regla, si nadie conserva fichas que puedan cruzar el río, si pasan 30 jugadas por bando sin capturas o si las dos personas se ponen de acuerdo." }] },
    { id: "notacion", p: 14, titulo: "Leer una jugada", sub: "Qué significa C2=5", pasos: [
      { tipo: "ver", fen: INI, t: "C2=5 se lee así: el cañón (C) de la columna 2 se mueve en horizontal (=) a la columna 5. Las letras son K general, A consejero, E elefante, H caballo, R carro, C cañón y P soldado.", flechas: F("azul", "h2e2") },
      { tipo: "jugada", fen: INI, t: "Haz la jugada C2=5. Recuerda que las columnas rojas se cuentan desde la derecha.", sol: ["h2e2"], mal: "La columna 2 es la segunda por la derecha; la 5, la del centro." },
      { tipo: "ver", fen: INI, t: "El signo + es avanzar y el −, retroceder. Con caballos, elefantes y consejeros, el último número es la columna de llegada: H2+3. Con el resto, cuántos pasos da: P7+1.", flechas: F("azul", "h0g2", "c3c4") },
      { tipo: "jugada", fen: INI, t: "Ahora juega H2+3.", sol: ["h0g2"], mal: "El caballo de la columna 2 avanza hasta la columna 3." },
      { tipo: "jugada", fen: INI, t: "Y ahora, R1+2.", sol: ["i0i2"], mal: "El carro de la columna 1 avanza dos pasos." }] },
    { id: "comienzo", p: 6, titulo: "Las primeras jugadas", sub: "El cañón central", pasos: [
      { tipo: "ver", fen: INI, t: "La primera jugada más popular es el cañón central: C2=5. Apunta por la columna del centro y amenaza el soldado que protege al general.", flechas: F("verde", "h2e2", "e2e6") },
      { tipo: "jugada", fen: INI, t: "Juega el cañón central con el cañón de la derecha.", sol: ["h2e2"] },
      { tipo: "ver", fen: "rnbakab1r/9/1c4nc1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RNBAKABNR w", t: "Las negras suelen responder sacando un caballo, H8+7, para defender ese soldado. Un refrán chino lo resume: 当头炮，马来跳, «al cañón de frente, el caballo salta».", flechas: F("azul", "h9g7") },
      { tipo: "serie", fen: "rnbakab1r/9/1c4nc1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RNBAKABNR w", t: "Sigue desarrollando: saca el caballo de la derecha, H2+3, y abre paso al carro con R1=2.", sol: ["h0g2", "i0h0"], mal: "Primero el caballo a la columna 3; después el carro, un paso a la izquierda.", ok: "El carro ya domina una columna abierta. ¡Ya puedes jugar una partida!" }] }
  ];
})();
