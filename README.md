# Ajedrez chino (xiangqi)

Aplicación web para aprender y jugar al ajedrez chino. HTML, CSS y JavaScript, sin compilación y sin servidor: se abre `app/index.html` o se publica la carpeta `app/`. Los datos se guardan solo en el navegador.

## Qué incluye

- **Aprende las fichas:** guía de los 14 caracteres (tradicionales y simplificados) y entrenador.
- **Siete juegos de fichas:** dibujo y carácter, progresivo, solo dibujo, carácter con guía de movimiento, letras, tradicional y simplificado; en madera o a color pleno.
- **Tutorial** (13 lecciones), **quiz** (38 preguntas) y «Vengo del ajedrez».
- **480 problemas** de mate en 1 a 4 y **40 partidas históricas**.
- **Partida para dos** con reloj y **contra la máquina** en cinco niveles, con pistas y explicación de las jugadas no permitidas.
- **Consulta de fichas y reglas** desde cualquier tablero, también en plena partida (botón «Reglas»). El reloj sigue corriendo.
- **Barra de valoración** en soldados: activada en el repaso y la explicación; en las partidas se activa con «Valoración» y se recuerda.
- **Explicación:** colocar fichas, flechas, marcas, pasos y mejor jugada.

## Motores

| Motor | Cuándo se usa | Licencia |
|---|---|---|
| Fairy-Stockfish (`fairy-stockfish-nnue.wasm`) | Nivel Experto, barra de valoración, pistas y «Mejor jugada», si está instalado y el servidor envía COOP y COEP | GPL-3.0 |
| Motor propio (`js/motor.js`) | Niveles 1 a 4, problemas, y todo lo demás cuando el otro no puede arrancar | Propio |

Fairy-Stockfish no está en el repositorio: es una dependencia de npm que `npm run build` copia en `app/js/motor/`. Sin él (al abrir `app/index.html` como archivo, o en un servidor sin cabeceras), se usa el motor propio.

## Publicar en Cloudflare

Una sola vez: **Workers & Pages › Create › Import a repository**, elegir este repositorio y poner:

| Campo | Valor |
|---|---|
| Nombre del proyecto | `xiangqi` (igual que en `wrangler.jsonc`) |
| Rama de producción | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Después, cada cambio en `main` se comprueba, se construye y se publica solo. Si las reglas no pasan la comprobación o falta el motor, no se publica nada y sigue la versión anterior.

## Reglas

Gana quien da mate o deja al rival sin jugadas. Pierde quien da jaque perpetuo (tercera repetición). Tablas: repetición sin jaque perpetuo, 30 jugadas por bando sin capturas (límite de xiangqi.com), nadie puede cruzar el río o acuerdo. **No se detecta la persecución perpetua.**

## Comprobaciones

- `node herramientas/probar-reglas.js`: recuentos de posiciones publicados (3.290.240 a 4 jugadas).
- `node herramientas/probar-motor.js`: enfrenta cada nivel con el anterior.

## Archivos

| Archivo | Para qué |
|---|---|
| `js/nucleo.js` | Reglas, final de partida y notación |
| `js/motor.js`, `js/fairy.js` | Motor propio y conexión con Fairy-Stockfish |
| `js/fichas.js`, `js/caracteres.js`, `js/tablero.js` | Fichas y tablero |
| `js/lecciones.js`, `js/preguntas.js` | Contenido del tutorial y del quiz |
| `js/app.js`, `partida.js`, `aprender.js`, `problemas.js`, `visor.js`, `explicacion.js` | Pantallas |

Las rutas de esta tabla están dentro de `app/`.

## Créditos

Problemas y partidas: [Wukong Xiangqi](https://github.com/maksimKorzh/wukong-xiangqi), de Maksym Korzh (MIT; ver `app/LICENCIA-WUKONG.txt`). Caracteres: Noto Serif CJK (SIL OFL 1.1). Caballo: DejaVu Sans. Los demás dibujos son propios.
