#!/usr/bin/env python3
"""Genera js/caracteres.js: los caracteres de las fichas como dibujos, para que se vean igual en cualquier equipo
aunque no tenga tipografías chinas. Origen: Noto Serif CJK (OFL 1.1) y, para el caballo, DejaVu Sans."""
import json, os
from fontTools.ttLib import TTCollection, TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
NOTO = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
DEJAVU = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
def trazo(fuente, c):
    gs = fuente.getGlyphSet(); g = gs[fuente.getBestCmap()[ord(c)]]
    b = BoundsPen(gs); g.draw(b); x0, y0, x1, y1 = b.bounds
    k = 100 / max(x1 - x0, y1 - y0)                       # centrado en el 0,0 y dentro de un cuadrado de 100
    p = SVGPathPen(gs, ntos=lambda n: str(round(n, 1)).removesuffix(".0"))
    g.draw(TransformPen(p, (k, 0, 0, -k, -k * (x0 + x1) / 2, k * (y0 + y1) / 2)))
    return p.getCommands()
fuentes = TTCollection(NOTO).fonts
sc, tc = fuentes[2], fuentes[3]
d = {}
for c in "帅仕相马车炮兵将士象卒": d[c] = trazo(sc, c)
for c in "帥傌俥將馬車砲楚河漢界棋": d[c] = trazo(tc, c)
d["♞"] = trazo(TTFont(DEJAVU), "♞")
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app", "js", "caracteres.js")
open(raiz, "w").write("/* Generado por herramientas/generar-caracteres.py: contornos de los caracteres, centrados en 0,0 y de 100 de lado. */\nwindow.CARACTERES = " + json.dumps(d, ensure_ascii=False, indent=0) + ";\n")
