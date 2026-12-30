/* Preguntas del quiz, por lección. op: la primera opción es la correcta (se barajan) · vf: verdadero o falso · toca: puntos válidos. ex: explicación. */
(function () {
  const INI = N.INICIAL;
  window.PREGUNTAS = [
    { l: "tablero", fen: INI, t: "¿Dónde se colocan las fichas?", op: ["En los cruces de las líneas", "Dentro de las casillas", "Solo en el palacio", "En las casillas oscuras"], ex: "Hay 9 columnas y 10 filas: 90 puntos." },
    { l: "tablero", fen: INI, t: "¿Quién empieza la partida?", op: ["Las rojas", "Las negras", "Se sortea cada vez", "Quien tenga más edad"], ex: "Empiezan las rojas y después se alternan." },
    { l: "tablero", fen: INI, t: "Toca cualquier soldado rojo.", toca: ["a3", "c3", "e3", "g3", "i3"], ex: "Los cinco soldados forman la primera línea." },
    { l: "carro", fen: INI, t: "Toca un carro negro.", toca: ["a9", "i9"], ex: "Los carros empiezan en las esquinas, como las torres." },
    { l: "carro", fen: pos("Ra4 pa7 Pd4"), t: "¿Cuál de estas jugadas puede hacer el carro?", op: ["Capturar el soldado negro", "Saltar por encima de su soldado", "Ir en diagonal", "Cambiar de columna y de fila a la vez"], ex: "El soldado negro está en su columna y no hay nada en medio." },
    { l: "carro", fen: pos("Re4 He2"), t: "El carro es la ficha más valiosa después del general.", vf: true, ex: "Suele valorarse en 9, el doble que un cañón o un caballo." },
    { l: "canon", fen: pos("Ce1 pe5 re9 ha1 cc1"), t: "Toca una ficha que el cañón pueda capturar.", toca: ["e9", "a1"], ex: "Tiene que haber exactamente una ficha entre el cañón y su objetivo." },
    { l: "canon", fen: pos("Cb2 hb6"), t: "Este cañón puede capturar el caballo.", vf: false, ex: "No hay ninguna ficha en medio que sirva de pantalla." },
    { l: "canon", fen: pos("Cb2 Pb4 hb8"), t: "La pantalla puede ser una ficha propia.", vf: true, ex: "Da igual de qué bando sea la ficha de en medio." },
    { l: "canon", fen: pos("Cb2 pb4 pb6 hb8"), t: "Con dos fichas en medio, el cañón también puede capturar el caballo.", vf: false, ex: "Solo salta por encima de una. Aquí puede capturar el segundo soldado." },
    { l: "caballo", fen: pos("Hd4 pd5 pf4"), t: "Toca la ficha que bloquea una pata del caballo.", toca: ["d5"], ex: "La que está pegada en línea recta. La otra está a dos puntos y no molesta." },
    { l: "caballo", fen: pos("He4 pe5"), t: "¿A cuántos puntos puede ir este caballo?", op: ["6", "8", "4", "2"], ex: "Tendría 8, pero la pata bloqueada le quita dos." },
    { l: "caballo", fen: INI, t: "El caballo salta por encima de otras fichas, como en el ajedrez.", vf: false, ex: "Una ficha pegada le bloquea la pata." },
    { l: "elefante", fen: pos("Eg4 pe6"), t: "Este elefante puede capturar el soldado negro.", vf: false, ex: "El elefante no cruza el río." },
    { l: "elefante", fen: pos("Ee2 Pd3"), t: "Toca un punto al que pueda ir el elefante.", toca: ["g4", "g0", "c0"], ex: "Hacia arriba a la izquierda no puede: el soldado ocupa el ojo." },
    { l: "elefante", fen: INI, t: "相 y 象 se mueven igual.", vf: true, ex: "Son la misma ficha: el rojo se escribe «ministro» y el negro, «elefante»." },
    { l: "palacio", fen: pos("Kd0 Ae1"), t: "¿Cómo se mueve el consejero?", op: ["Un paso en diagonal, dentro del palacio", "Un paso recto, dentro del palacio", "En diagonal, los pasos que quiera", "Como el general, por todo el tablero"], ex: "Solo pisa el centro y las esquinas del palacio." },
    { l: "palacio", fen: pos("Ke0 kd9"), t: "Toca el punto al que no puede ir el general rojo aunque esté pegado a él.", toca: ["d0"], ex: "Los generales quedarían cara a cara, sin nada en medio." },
    { l: "palacio", fen: pos("Ke0 Pe4 ke9"), t: "Esta posición está permitida.", vf: true, ex: "Los generales comparten columna, pero hay una ficha entre ellos." },
    { l: "soldado", fen: pos("Pc6 pd6"), t: "Este soldado rojo puede capturar al negro.", vf: true, ex: "Ya ha cruzado el río, así que también captura hacia los lados." },
    { l: "soldado", fen: pos("Pc4"), t: "¿Qué puede hacer este soldado?", op: ["Solo avanzar un paso", "Avanzar o ir a los lados", "Avanzar dos pasos", "Capturar en diagonal"], ex: "Está en la orilla, pero todavía no ha cruzado." },
    { l: "soldado", fen: pos("Pe9"), t: "Un soldado que llega a la última fila se convierte en otra ficha.", vf: false, ex: "No hay coronación. En la última fila solo puede moverse a los lados." },
    { l: "jaque", fen: pos("Ce2 Pe5 ke9 Kd0"), t: "El general negro está en jaque.", vf: true, ex: "El cañón dispara por encima de su propio soldado." },
    { l: "jaque", fen: pos("Ce2 Pe5 ae8 ke9 Kd0"), t: "El general negro está en jaque.", vf: false, ex: "Hay dos fichas en medio y el cañón necesita una." },
    { l: "jaque", fen: pos("Ce2 Pe5 ke9 Kd0"), t: "¿Cuál de estas NO es una forma de escapar del jaque de un cañón?", op: ["Dejarlo como está y dar otro jaque", "Poner otra ficha en medio", "Capturar el cañón", "Mover el general"], ex: "Hay que salir del jaque en esa misma jugada." },
    { l: "mate", fen: pos("Pe8 Kf0 kd9"), t: "Juegan las negras y no pueden mover. ¿Qué pasa?", op: ["Ganan las rojas", "Son tablas", "Las negras pasan turno", "Se repite la jugada"], ex: "Quien no puede mover pierde, esté o no en jaque." },
    { l: "mate", fen: pos("Ra9 Rb8 ke9 Kd0"), t: "Esto es jaque mate a las negras.", vf: true, ex: "Un carro da jaque y el otro cierra la fila de abajo." },
    { l: "tablas", fen: pos("Re5 kd9 ad8 Ke0"), t: "¿Qué pasa si alguien da jaque sin parar repitiendo la posición?", op: ["Pierde quien da los jaques", "Son tablas", "Gana quien da los jaques", "No pasa nada"], ex: "El jaque perpetuo está prohibido." },
    { l: "tablas", fen: pos("Ke0 Ad0 kd9 ee7"), t: "Con estas fichas todavía se puede ganar.", vf: false, ex: "Ninguna de ellas puede cruzar el río: son tablas." },
    { l: "notacion", fen: INI, t: "¿Qué significa C2=5?", op: ["El cañón de la columna 2 va a la 5", "El cañón avanza de la fila 2 a la 5", "El caballo captura en la columna 5", "Dos cañones valen 5 puntos"], ex: "C es cañón; el signo = indica un movimiento en horizontal." },
    { l: "notacion", fen: INI, t: "Toca el caballo rojo de la columna 2.", toca: ["h0"], ex: "Las rojas cuentan las columnas desde su derecha." },
    { l: "notacion", fen: INI, t: "La H de la notación internacional es el caballo.", vf: true, ex: "Viene del inglés «horse». El carro es R y el cañón, C." },
    { l: "comienzo", fen: "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RNBAKABNR b", t: "Las rojas han jugado el cañón central. ¿Cuál es la respuesta más habitual?", op: ["Sacar un caballo", "Mover el general", "Adelantar un consejero", "Retroceder un carro"], ex: "El caballo protege el soldado del centro." }
  ];
})();
