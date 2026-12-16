#!/usr/bin/env python3
"""Assert what a favicon PNG actually contains, pixel by pixel. Exits 1 on any miss.

  check.py icon-light.png --size 32 --transparent --glyph '#1E6E73'
  check.py icon-light.png --size 32 --transparent --fit long --glyph '#1E6E73'   # a non-square mark
  check.py apple-icon.png --size 180 --opaque --inset 10 --glyph '#6FD3C9' --plate '#0B2530'

Checks: the frame size; --transparent = fully transparent pixels exist AND the glyph's bounding
box touches all four edges (transparent icons carry no inset); with --fit long, a mark that is not
square touches the two edges of its long axis and is centered, within a pixel, on the other; --opaque = every
pixel at alpha 255; --inset P = the glyph sits P% from every side, within a pixel; --glyph and
--plate = those colors are what the pixels are (within a small tolerance for antialiasing).
"Has an alpha channel" is not "transparent", which is why this reads pixels and not the format.
Stdlib only: a minimal PNG decoder for 8-bit RGB/RGBA non-interlaced files (what Chrome writes).
"""
import argparse
import struct
import sys
import zlib
from collections import Counter


def read_png(path):
    data = open(path, "rb").read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        sys.exit(f"{path}: not a PNG")
    pos, idat, hdr = 8, b"", None
    while pos < len(data):
        ln = struct.unpack(">I", data[pos:pos + 4])[0]
        typ, body = data[pos + 4:pos + 8], data[pos + 8:pos + 8 + ln]
        pos += 12 + ln
        if typ == b"IHDR":
            hdr = struct.unpack(">IIBBBBB", body)
        elif typ == b"IDAT":
            idat += body
    w, h, depth, ctype, _, _, interlace = hdr
    if depth != 8 or interlace != 0 or ctype not in (2, 6):
        sys.exit(f"{path}: only 8-bit RGB/RGBA non-interlaced PNGs are supported")
    bpp = 4 if ctype == 6 else 3
    raw, stride = zlib.decompress(idat), w * bpp
    px, prev, i = [], bytearray(stride), 0
    for _ in range(h):
        f, line = raw[i], bytearray(raw[i + 1:i + 1 + stride])
        i += 1 + stride
        for x in range(stride):
            a = line[x - bpp] if x >= bpp else 0
            b = prev[x]
            c = prev[x - bpp] if x >= bpp else 0
            if f == 1:
                line[x] = (line[x] + a) & 255
            elif f == 2:
                line[x] = (line[x] + b) & 255
            elif f == 3:
                line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                pp = a + b - c
                pa, pb, pc = abs(pp - a), abs(pp - b), abs(pp - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        for k in range(0, stride, bpp):
            px.append((line[k], line[k + 1], line[k + 2], line[k + 3] if bpp == 4 else 255))
        prev = line
    return w, h, px


def hex_rgb(s):
    s = s.lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)  # #fff
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def near(p, rgb, tol=40):
    return sum(abs(p[k] - rgb[k]) for k in range(3)) <= tol


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("png")
    ap.add_argument("--size", type=int)
    ap.add_argument("--transparent", action="store_true")
    ap.add_argument("--opaque", action="store_true")
    ap.add_argument("--inset", type=float, help="expected inset, percent per side")
    ap.add_argument("--glyph", help="expected mark color")
    ap.add_argument("--plate", help="expected plate color")
    ap.add_argument("--fit", choices=["square", "long"], default="square",
                    help="square (default): touch all four edges; long: touch the long axis, centered on the other")
    a = ap.parse_args()

    w, h, px = read_png(a.png)
    n = len(px)
    fails = []
    if a.size and (w, h) != (a.size, a.size):
        fails.append(f"size is {w}x{h}, expected {a.size}x{a.size}")
    transparent = sum(1 for p in px if p[3] == 0)
    opaque = sum(1 for p in px if p[3] == 255)

    if a.glyph:
        g = hex_rgb(a.glyph)
        hits = [(i % w, i // w) for i, p in enumerate(px) if p[3] > 20 and near(p, g)]
    else:
        hits = [(i % w, i // w) for i, p in enumerate(px) if p[3] > 20]
    if not hits:
        fails.append("no glyph pixels found" + (f" in {a.glyph}" if a.glyph else ""))
        l = r = t = b = -1
    else:
        l, r = min(x for x, _ in hits), max(x for x, _ in hits)
        t, b = min(y for _, y in hits), max(y for _, y in hits)
    ins = (l, w - 1 - r, t, h - 1 - b)

    if a.transparent:
        if transparent == 0:
            fails.append("no fully transparent pixel (an alpha channel is not transparency)")
        if hits and a.fit == "square" and any(v != 0 for v in ins):
            fails.append(f"glyph does not touch all four edges: inset L/R/T/B = {ins}"
                         " (a mark that is not square: pass --fit long)")
        if hits and a.fit == "long":
            lx, rx, ty, by = ins
            wide = (r - l) >= (b - t)
            edges, cross = ((lx, rx), (ty, by)) if wide else ((ty, by), (lx, rx))
            if any(v != 0 for v in edges):
                fails.append(f"glyph does not touch both ends of its long axis: inset L/R/T/B = {ins}")
            if abs(cross[0] - cross[1]) > 1:
                fails.append(f"glyph is not centered on its short axis: inset L/R/T/B = {ins}")
    if a.opaque and opaque != n:
        fails.append(f"{n - opaque} pixels are not fully opaque; a plate must be")
    if a.inset is not None and hits:
        want = round(w * a.inset / 100)
        sides = ins if a.fit == "square" else (
            ins[:2] if (r - l) >= (b - t) else ins[2:])  # a long mark sits at the inset on its long axis
        if any(abs(v - want) > 1 for v in sides):
            fails.append(f"inset L/R/T/B = {ins}, expected {want}px ({a.inset:g}%) on every side")
    full = lambda c: "#%02x%02x%02x" % hex_rgb(c)
    top = Counter("#%02x%02x%02x" % p[:3] for p in px if p[3] == 255).most_common(3)
    # the corners, not the most common color: a solid mark at the right 10% inset outweighs its plate
    corners = {"#%02x%02x%02x" % px[i][:3] for i in (0, w - 1, n - w, n - 1)}
    if a.plate and corners != {full(a.plate)}:
        fails.append(f"corner colors are {sorted(corners)}, expected plate {a.plate}")
    if a.glyph:
        gl = full(a.glyph)
        if gl not in [c for c, _ in top]:
            fails.append(f"glyph color {a.glyph} is not among the top opaque colors {top}")

    glyph_px = (r - l + 1) if hits else 0
    print(f"{a.png}: {w}x{h}, transparent {100 * transparent / n:.0f}%, opaque {100 * opaque / n:.0f}%")
    print(f"  glyph bbox x{l}-{r} y{t}-{b} = {glyph_px}px ({100 * glyph_px / w:.0f}% of the frame), inset L/R/T/B {ins}")
    print(f"  top opaque colors {top}")
    if fails:
        print("  FAIL: " + "; ".join(fails))
        sys.exit(1)
    print("  PASS")


if __name__ == "__main__":
    main()
