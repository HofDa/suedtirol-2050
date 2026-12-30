"""The zero of Atkinson Hyperlegible Next has a slash, which makes "2050" hard to
read for young pupils. Takes the slash out and prints the CSS for css/app.css.
  pip install fonttools brotli && python tools/null.py
Allowed by the SIL Open Font License; the result keeps that licence."""
import base64, io, pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib.instancer import instantiateVariableFont

source = pathlib.Path(__file__).parent.parent / 'vendor/fonts/atkinson-next-latin.woff2'
for weight in (400, 600, 700):
    font = instantiateVariableFont(TTFont(source), {'wght': weight})
    glyf, name = font['glyf'], font.getBestCmap()[0x30]
    points, ends, flags = glyf[name].getCoordinates(glyf)
    outer, slots = list(points[:ends[0] + 1]), list(points[ends[0] + 1:])
    box = lambda p: (min(x for x, _ in p), min(y for _, y in p), max(x for x, _ in p), max(y for _, y in p))
    (a, b, c, d), (e, f, g, h) = box(outer), box(slots)
    # the hole: the outline once more, squeezed to where the two halves reach
    inner = [(round(e + (x - a) * (g - e) / (c - a)), round(f + (y - b) * (h - f) / (d - b))) for x, y in outer]
    on = list(flags[:ends[0] + 1])
    glyph = glyf[name]
    glyph.coordinates = GlyphCoordinates(outer + inner[::-1])
    glyph.flags = bytearray(on + on[::-1])
    glyph.endPtsOfContours = [len(outer) - 1, 2 * len(outer) - 1]
    glyph.numberOfContours = 2
    if hasattr(glyph, 'program'): glyph.program.fromBytecode([])
    glyph.recalcBounds(glyf)
    width, bearing = font['hmtx'][name]
    fb = FontBuilder(font['head'].unitsPerEm, isTTF=True)
    fb.setupGlyphOrder(['.notdef', 'zero']); fb.setupCharacterMap({0x30: 'zero'})
    fb.setupGlyf({'.notdef': TTGlyphPen(None).glyph(), 'zero': glyph}); fb.setupHorizontalMetrics({'.notdef': (width, 0), 'zero': (width, bearing)})
    fb.setupHorizontalHeader(ascent=font['hhea'].ascent, descent=font['hhea'].descent)
    fb.setupNameTable({'familyName': 'Ort Null', 'styleName': str(weight)}); fb.setupOS2(usWeightClass=weight); fb.setupPost(keepGlyphNames=False)
    fb.font.flavor = 'woff2'; out = io.BytesIO(); fb.save(out)
    print(f'@font-face {{ font-family: "Ort Null"; font-weight: {weight}; unicode-range: U+30; src: url(data:font/woff2;base64,{base64.b64encode(out.getvalue()).decode()}) format("woff2"); }}')
