#!/usr/bin/env python3
"""Rasterize a mark to a favicon PNG with headless Chrome.

Transparent ground, edge to edge (the default), or a plate with an inset (the default inset is
10% per side whenever --plate is given). The mark is either:
  --svg-file mark.svg   a whole SVG: any elements, strokes and viewBox shape (what logo-lab's
                        export-mark.mjs writes). It is trimmed to its painted pixels, scaled so its
                        long side fills the frame, and centered on the short side. --fill sets the
                        CSS color, so the mark should draw in currentColor.
  --path "M..." --viewbox N, or --path-file (an .svg's first <path d> and its square viewBox, or a
                        text file with the d data): one filled path in a square box.

Why a wrapper page and not the SVG file itself: a bare SVG opened in Chrome picks up the 8px
body margin and renders offset. Why headless Chrome and not librsvg/sharp: it rasterizes exactly
what browsers rasterize, and it is already on the machine.
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile

CHROME_CANDIDATES = [
    os.environ.get("CHROME"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    shutil.which("google-chrome"),
    shutil.which("google-chrome-stable"),
    shutil.which("chromium"),
    shutil.which("chromium-browser"),
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
]


def find_chrome():
    for c in CHROME_CANDIDATES:
        if c and os.path.exists(c):
            return c
    sys.exit("no Chrome/Chromium found; set CHROME=/path/to/binary")


def read_mark(args):
    if args.path:
        if not args.viewbox:
            sys.exit("--viewbox is required with --path (the square coordinate size of the path)")
        return args.path, float(args.viewbox)
    text = open(args.path_file, encoding="utf-8").read()
    if args.path_file.lower().endswith(".svg"):
        m = re.search(r'<path[^>]*\sd="([^"]+)"', text, re.S)
        if not m:
            sys.exit("no <path d=...> in the SVG")
        d = m.group(1)
        vb = args.viewbox
        if not vb:
            v = re.search(r'viewBox="\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*"', text)
            if not v or v.group(1) != v.group(2):
                sys.exit("could not read a square viewBox from the SVG; pass --viewbox")
            vb = float(v.group(1))
        return d, float(vb)
    if not args.viewbox:
        sys.exit("--viewbox is required with a plain path-data file")
    return text.strip(), float(args.viewbox)


def shoot(html, out, w, h):
    with tempfile.TemporaryDirectory() as tmp:
        page = os.path.join(tmp, "icon.html")
        open(page, "w", encoding="utf-8").write(html)
        cmd = [
            find_chrome(), "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
            "--default-background-color=00000000", f"--screenshot={out}", f"--window-size={w},{h}",
            "file://" + page,
        ]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(out):
            sys.exit(f"chrome failed ({r.returncode}):\n{r.stderr[-800:]}")


def read_svg(path):
    """(viewBox as [x, y, w, h], inner markup) of a whole SVG file."""
    text = open(path, encoding="utf-8").read()
    m = re.search(r"<svg\b([^>]*)>(.*)</svg>", text, re.S)
    if not m:
        sys.exit(f"{path}: no <svg> element")
    v = re.search(r'viewBox="([^"]+)"', m.group(1))
    if not v:
        sys.exit(f"{path}: the <svg> needs a viewBox")
    vb = [float(n) for n in re.split(r"[\s,]+", v.group(1).strip())]
    # Outline icons put fill="none" stroke="currentColor" on the <svg> itself: carry what it sets to
    # the shapes, or they come out as solid black blobs. With no fill anywhere, --fill is the color.
    attrs = dict(re.findall(r'\b((?:fill|stroke)(?:-[a-z]+)?|clip-rule|opacity|style)="([^"]*)"', m.group(1)))
    attrs.setdefault("fill", "currentColor")
    root = " ".join(f'{k}="{val}"' for k, val in attrs.items())
    return vb, f"<g {root}>{m.group(2)}</g>"


def place(vb, inner, size, glyph, fill):
    """The mark scaled so its long side is `glyph` px, centered in a `size` px frame."""
    x, y, w, h = vb
    s = glyph / max(w, h)
    ox, oy = (size - w * s) / 2, (size - h * s) / 2
    return (f'<g style="color:{fill}" transform="translate({ox:.4f} {oy:.4f}) scale({s:.6f}) '
            f'translate({-x:.4f} {-y:.4f})">{inner}</g>')


def trim_box(vb, inner, fill):
    """Render big once, read the painted pixels, return the viewBox of what actually paints.
    A logo's viewBox usually carries margin, and getBBox ignores stroke width; pixels don't."""
    from check import read_png  # same folder; stdlib PNG decoder
    big = 1024
    with tempfile.TemporaryDirectory() as tmp:
        probe = os.path.join(tmp, "probe.png")
        html = ('<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:transparent}'
                f'svg{{display:block}}</style><svg width="{big}" height="{big}" viewBox="0 0 {big} {big}">'
                f'{place(vb, inner, big, big, fill)}</svg>')
        shoot(html, probe, big, big)
        w, h, px = read_png(probe)
    hits = [(i % w, i // w) for i, p in enumerate(px) if p[3] > 8]
    if not hits:
        sys.exit("the SVG paints nothing (is it drawn in currentColor, or hidden?)")
    l, r = min(p[0] for p in hits), max(p[0] for p in hits) + 1
    t, b = min(p[1] for p in hits), max(p[1] for p in hits) + 1
    x, y, vw, vh = vb
    s = big / max(vw, vh)
    ox, oy = (big - vw * s) / 2, (big - vh * s) / 2
    return [x + (l - ox) / s, y + (t - oy) / s, (r - l) / s, (b - t) / s]


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--path", help='SVG path data (the d attribute)')
    p.add_argument("--path-file", help=".svg file (first path + viewBox) or a file holding the d data")
    p.add_argument("--viewbox", type=float, help="square viewBox side of the path (read from an .svg when possible)")
    p.add_argument("--svg-file", help="a whole SVG mark (any elements, strokes, aspect); drawn in currentColor = --fill")
    p.add_argument("--size", type=int, required=True, help="output pixel size (square)")
    p.add_argument("--fill", required=True, help="mark color, e.g. '#1E6E73'")
    p.add_argument("--plate", help="plate color; omit for a transparent ground")
    p.add_argument("--inset", type=float, help="percent per side; default 0 without a plate, 10 with one")
    p.add_argument("--out", required=True)
    args = p.parse_args()
    if not (args.path or args.path_file or args.svg_file):
        sys.exit("give --svg-file, --path or --path-file")

    inset = args.inset if args.inset is not None else (10.0 if args.plate else 0.0)
    size = args.size
    glyph = round(size * (1 - 2 * inset / 100))
    plate = f'<rect width="{size}" height="{size}" fill="{args.plate}"/>' if args.plate else ""
    bg = args.plate if args.plate else "transparent"
    out = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)

    if args.svg_file:
        vb, inner = read_svg(args.svg_file)
        vb = trim_box(vb, inner, args.fill)  # the painted box, strokes included
        body = place(vb, inner, size, glyph, args.fill)
    else:
        d, vbs = read_mark(args)
        off = (size - glyph) / 2
        # Integer offsets when the inset lands on a pixel and the scale as a plain float, so a
        # re-run reproduces earlier files byte for byte.
        off_s = str(int(off)) if off == int(off) else repr(off)
        body = f'<g transform="translate({off_s} {off_s}) scale({glyph / vbs})"><path d="{d}" fill="{args.fill}"/></g>'
    html = (
        '<!doctype html><meta charset=utf-8>'
        f'<style>html,body{{margin:0;background:{bg}}}svg{{display:block}}</style>'
        f'<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}">{plate}{body}</svg>'
    )
    shoot(html, out, size, size)
    ground = f"plate {args.plate}, inset {inset:g}%" if args.plate else "transparent, long side edge to edge"
    print(f"wrote {out}: {size}px, mark {args.fill} at {glyph}px ({100 * glyph / size:.0f}%), {ground}")


if __name__ == "__main__":
    main()
