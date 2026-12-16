#!/usr/bin/env python3
"""Render the approval sheet for a favicon set, or the Apple-inset candidate comparison.

  sheet.py --light icon-light.png --dark icon-dark.png [--apple apple-icon.png] --out sheet.png
  sheet.py --candidates --svg-file mark.svg --fill '#6FD3C9' --plate '#0B2530' --out apple-candidates.png

The sheet shows both tab icons at 16/32/64 on a light and a dark tab strip, 6x zooms over a
checkerboard (so transparency is visible, not assumed), and the Apple icon through an iOS-style
22% rounded mask. --candidates renders the plated icon at 19/12/10/6% insets through that mask;
10% is the standing rule and this sheet is how it was chosen (2026-09-16).
"""
import argparse
import base64
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render import find_chrome, place, read_mark, read_svg, trim_box  # noqa: E402


def data_uri(path):
    return "data:image/png;base64," + base64.b64encode(open(path, "rb").read()).decode()


def shoot(html, out, width, height):
    with tempfile.TemporaryDirectory() as tmp:
        page = os.path.join(tmp, "sheet.html")
        open(page, "w", encoding="utf-8").write(html)
        r = subprocess.run([find_chrome(), "--headless", "--disable-gpu", "--force-device-scale-factor=2",
                            f"--screenshot={out}", f"--window-size={width},{height}", "file://" + page],
                           capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(out):
            sys.exit(f"chrome failed: {r.stderr[-600:]}")


CSS = """body{margin:0;font:13px/1.4 -apple-system,system-ui,sans-serif;background:#888;padding:20px;width:760px}
.strip{display:flex;align-items:center;gap:28px;padding:14px 18px;border-radius:8px;margin-bottom:12px}
.light{background:#f2f2f2;color:#333}.dark{background:#202124;color:#ddd}
.tab{display:flex;align-items:center;gap:8px} img{image-rendering:pixelated}
.zoom{display:flex;gap:20px;margin-top:8px}.zoom div{text-align:center;color:#fff;font-size:12px}
.chk{background:conic-gradient(#ccc 25%,#fff 0 50%,#ccc 0 75%,#fff 0) 0 0/16px 16px;display:inline-block;line-height:0}
.lab{width:110px;font-weight:600}"""


def sheet(a):
    L, D = data_uri(a.light), data_uri(a.dark)
    strip = lambda cls, label, src: (
        f'<div class="strip {cls}"><span class="lab">{label}</span>'
        f'<span class="tab"><img src="{src}" width=16 height=16>16px</span>'
        f'<span class="tab"><img src="{src}" width=32 height=32>32px</span>'
        f'<span class="tab"><img src="{src}" width=64 height=64>64px</span></div>')
    apple = (f'<div><img src="{data_uri(a.apple)}" width=192 height=192 style="border-radius:42px"><br>'
             f'{os.path.basename(a.apple)} · iOS mask</div>') if a.apple else ""
    html = (f'<!doctype html><meta charset=utf-8><style>{CSS}</style>'
            + strip("light", f"Light tab strip<br><small>{os.path.basename(a.light)}</small>", L)
            + strip("dark", f"Dark tab strip<br><small>{os.path.basename(a.dark)}</small>", D)
            + f'<div class="zoom"><div><span class="chk"><img src="{L}" width=192 height=192></span><br>'
              f'{os.path.basename(a.light)} · 6x · checkerboard = transparency</div>'
              f'<div><span class="chk"><img src="{D}" width=192 height=192></span><br>{os.path.basename(a.dark)} · 6x</div>'
              f'{apple}</div>')
    shoot(html, a.out, 800, 470)


CAND_CSS = """body{margin:0;background:#e9e9ee;font:13px/1.35 -apple-system,system-ui,sans-serif;color:#222;padding:22px;width:900px}
.row{display:flex;gap:26px;align-items:flex-start}.t{text-align:center}
.ic{width:180px;height:180px;border-radius:40px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.18);line-height:0}
.ic svg{display:block}.cap{margin-top:10px;font-weight:600}small{font-weight:400;color:#555}h1{font-size:14px;margin:0 0 14px}"""


def candidates(a):
    if a.svg_file:
        box, inner = read_svg(a.svg_file)
        box = trim_box(box, inner, a.fill)
        mark = lambda g, off: place(box, inner, s, g, a.fill)
    else:
        d, vb = read_mark(a)
        mark = lambda g, off: f'<g transform="translate({off} {off}) scale({g / vb})"><path d="{d}" fill="{a.fill}"/></g>'
    s = 180
    tiles = []
    for label, pct in (("19% (loose)", 19), ("12%", 12), ("10% (the rule)", 10), ("6% (cropped)", 6)):
        g = round(s * (1 - 2 * pct / 100))
        off = (s - g) / 2
        tiles.append(
            f'<div class="t"><div class="ic"><svg width="{s}" height="{s}" viewBox="0 0 {s} {s}">'
            f'<rect width="{s}" height="{s}" fill="{a.plate}"/>{mark(g, off)}</svg></div>'
            f'<div class="cap">{label}<br><small>mark {g}px = {round(100 * g / s)}%</small></div></div>')
    html = (f'<!doctype html><meta charset=utf-8><style>{CAND_CSS}</style>'
            f'<h1>Apple touch icon · 180px · iOS-style rounded mask (corner radius 22%)</h1><div class="row">{"".join(tiles)}</div>')
    shoot(html, a.out, 940, 300)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--light"); ap.add_argument("--dark"); ap.add_argument("--apple")
    ap.add_argument("--candidates", action="store_true")
    ap.add_argument("--svg-file"); ap.add_argument("--path"); ap.add_argument("--path-file"); ap.add_argument("--viewbox", type=float)
    ap.add_argument("--fill"); ap.add_argument("--plate")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    a.out = os.path.abspath(a.out)
    if a.candidates:
        if not (a.fill and a.plate and (a.svg_file or a.path or a.path_file)):
            sys.exit("--candidates needs --svg-file, --path or --path-file, --fill and --plate")
        candidates(a)
    else:
        if not (a.light and a.dark):
            sys.exit("--light and --dark are required (and --apple if there is one)")
        sheet(a)
    print(f"wrote {a.out}")


if __name__ == "__main__":
    main()
