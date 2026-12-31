"""Rebuilds fonts/knock-symbols.woff2 from the drawings in content/knock.js.

A phone's pointer control can only be sent characters, so the ghost game's
symbols are also a small font. Run after changing a drawing:

    pip install fonttools brotli skia-pathops
    python3 priv/scripts/party_symbols_font.py
"""
import json
import pathlib
import subprocess

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

PARTY = pathlib.Path(__file__).resolve().parents[1] / "static" / "party"
READ = "import {symbols} from './content/knock.js'; console.log(JSON.stringify(symbols))"
symbols = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", READ], cwd=PARTY))


def outline(d):
    path = pathops.Path()
    if d:
        parse_path(d, path.getPen(glyphSet=None))
    return path


def stroked(d, width):
    path = outline(d)
    if d:
        path.stroke(width, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    path.convertConicsToQuads()
    path.simplify()
    return path


glyphs, characters = {".notdef": TTGlyphPen(None).glyph()}, {}
for name, (character, fill, line, cut) in symbols.items():
    shape = outline(fill)
    shape.fillType = pathops.FillType.EVEN_ODD
    shape.convertConicsToQuads()
    shape.simplify()
    shape = pathops.op(shape, stroked(line, 7), pathops.PathOp.UNION)
    if cut:
        shape = pathops.op(shape, stroked(cut, 4.5), pathops.PathOp.DIFFERENCE)
    shape.convertConicsToQuads()
    shape.simplify(clockwise=True)
    pen = TTGlyphPen(None)
    shape.draw(TransformPen(Cu2QuPen(pen, 1.0), (10, 0, 0, -10, 0, 880)))
    glyphs[name] = pen.glyph()
    characters[ord(character)] = name

font = FontBuilder(1000, isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(characters)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics({k: (1000, getattr(g, "xMin", 0)) for k, g in glyphs.items()})
font.setupHorizontalHeader(ascent=880, descent=-120)
font.setupNameTable({"familyName": "Knock Symbols", "styleName": "Regular"})
font.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=880, usWinDescent=120)
font.setupPost()
font.font.flavor = "woff2"
font.save(PARTY / "fonts" / "knock-symbols.woff2")
