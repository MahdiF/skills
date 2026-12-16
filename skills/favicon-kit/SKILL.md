---
name: favicon-kit
description: "Ship a site's favicon set from a mark that already exists: transparent light/dark tab icons, the plated Apple touch icon, head tags, theme switching, proven in a browser. Use for any favicon or tab-icon fix. Not for inventing a mark (logo-lab)."
---

# favicon-kit: ship a favicon set from an existing mark

The mark already exists; this skill turns it into the icon files a site needs, declares them
correctly, and proves the result. It exists because the naive version of this job went wrong in
four separate ways on a production site, each of them invisible until measured: a PNG "fallback"
that quietly replaced the transparent SVG, an alpha channel that was not transparency, a favicon
that could not follow the site's theme toggle, and a framework that re-created the icon link
behind the code's back. The rules and scripts below are those four lessons plus one framing rule.
`references/findings.md` has the evidence.

**Dependencies:** headless Chrome or Chromium (`CHROME=/path` overrides the search) and Python 3
(stdlib only: no npm packages, no image libraries). The scripts live in this skill's own
`scripts/` folder; below, `$S` stands for that folder's path wherever the skill is installed.

## 0. Inputs (ask only for what is missing)

- **The mark**, one of:
  - **A whole SVG file** (`--svg-file`): any elements, strokes and shape, drawn in
    `currentColor`. This is what logo-lab hands over (`mark.svg` and the designed small
    form `mark-small.svg`; use the small form for the tab icons).
  - **One filled path** (`--path "M…" --viewbox N`, or `--path-file`) in a square box.

  Prefer what the site already renders (a `MARK_PATH` constant, an inlined component): the
  favicon must be the same geometry as the mark on the page, and a fresh export drifts.
- **Two brand colors** for the mark itself: the one it wears on a light ground and the one on a
  dark ground (e.g. `#1E6E73` / `#6FD3C9`). If the brand has one color only, use it twice.
- **The plate color** for the Apple icon (usually the brand's ink or its dark ground).
- **The framework**: Next App Router, plain HTML, Astro, Vite… decides the declaration recipe.

## 1. The rules

1. **Transparent icons touch the edges.** No inset, ever: at 16px every pixel is doing work, and
   a disc that fills the frame reads; one inset 3px reads as a smaller, paler mark. A mark that
   is not square touches both ends of its long side and is centered on the other.
2. **Only plated icons get an inset, and it is 10% per side** (the mark at 80% of the frame,
   Apple's icon-grid ratio for a primary circle). iOS masks only the corners, so nothing forces
   more; 19% read loose, 6% reads cropped. The Apple touch icon is the plated one: iOS needs it
   opaque and rounds it itself, so bake no rounding into the file.
3. **PNG, not SVG, for the tab icon.** With an SVG and a PNG both declared, Chromium takes the PNG
   and never fetches the SVG, in either order; Safari takes SVG icons only from version 26, and
   link unfurlers not at all. So the PNG is the icon. Do not ship an `icon.svg` "for the browsers
   that support it": it is dead weight that hides what Chrome really shows.
4. **One PNG per brand color, and the tab icon follows the SITE's theme, not only the OS.** A
   favicon is a separate document: neither a class on `<html>` nor a `prefers-color-scheme` query
   inside an SVG can see the site's own toggle. The page's JavaScript has to swap it.
5. **Never render or mutate the icon `<link>` through React.** React 19 hoists `<link>`s and
   reconciles them by href; rendering, swapping, or hand-editing them left two icon links in
   `<head>` every time, and the browser's pick between two is undefined. The one icon link is
   created by an inline script during parse and only its `href` ever changes.
6. **Prove it in pixels and in a browser, never by format.** "Has an alpha channel" is not
   "transparent" (the broken PNGs were `rgba` with every pixel at `a=255`), and reading the
   served HTML proves nothing about which icon the browser chose.

## 2. Render

`render.py` builds a zero-margin wrapper page and screenshots it with headless Chrome at device
scale 1 (a bare SVG file picks up the 8px body margin and renders offset; the wrapper is the fix).
With `--svg-file` it first trims the mark to its painted pixels (a logo's viewBox usually carries
margin, and `getBBox` ignores stroke width), then fits the long side to the frame.

```bash
W=$(mktemp -d)   # work outside the site: nothing in it changes before the user says yes
# tab icons: transparent, edge to edge, one per brand color (the small form, if the mark has one)
python3 $S/render.py --svg-file mark-small.svg --size 32 --fill '#1E6E73' --out $W/icon-light.png
python3 $S/render.py --svg-file mark-small.svg --size 32 --fill '#6FD3C9' --out $W/icon-dark.png
# Apple touch icon: plated, 10% inset (the default whenever --plate is given)
python3 $S/render.py --svg-file mark.svg --size 180 --fill '#6FD3C9' --plate '#0B2530' --out $W/apple-icon.png
```

An outline mark (`fill="none" stroke="currentColor"` on the `<svg>`) works as it is. A single filled path works too: `--path "M…" --viewbox 320` or `--path-file mark.svg` (its first
`<path d>` and a square viewBox). 32px is the tab icon size that survives 1x and 2x tab strips;
add a 512px plated `--inset 10` variant only when a PWA manifest asks for a maskable icon.

## 3. Check (hard assertions, before anything is committed)

```bash
python3 $S/check.py $W/icon-light.png --size 32 --transparent --glyph '#1E6E73'
python3 $S/check.py $W/icon-dark.png  --size 32 --transparent --glyph '#6FD3C9'
python3 $S/check.py $W/apple-icon.png --size 180 --opaque --inset 10 --glyph '#6FD3C9' --plate '#0B2530'
```

Add `--fit long` for a mark that is not square. Each check prints the frame size, the share of
fully transparent pixels, the glyph's bounding box and per-side inset, and the top colors, then
exits non-zero on any miss: a transparent icon that doesn't reach its edges, a plate with any
transparent pixel, an inset off by more than a pixel, a color that is not the one asked for.
Treat a failure as a bug in the inputs, not something to wave through.

## 4. Sheet it (the approval step)

```bash
python3 $S/sheet.py --light $W/icon-light.png --dark $W/icon-dark.png --apple $W/apple-icon.png --out $W/favicon-sheet.png
```

One image: both tab icons at 16, 32 and 64px on a light and a dark tab strip, 6x zooms over a
checkerboard (transparency made visible), and the Apple icon through an iOS-style 22% mask. Show
it to the user and wait for their word. **Only then copy the three icons from `$W` into the site's
public folder**, saying so first if a file with the same name is already there. When the Apple inset is in
question, `sheet.py --candidates --svg-file mark.svg` renders 19, 12, 10 and 6% side by side through the mask; 10% is
the rule, and that sheet is how the rule was chosen.

## 5. Declare, per framework

Read `references/declare.md` for the recipe. The shape is the same everywhere:

- Delete every other icon the framework would emit (Next: `app/icon.*`, `app/apple-icon.*`; any
  `favicon.ico` link; any `icon.svg` link).
- Declare the **Apple icon only** through the framework's metadata.
- Add the theme-following tab icon: `references/theme-favicon.tsx` for Next/React (an inline
  creator script plus an effect that changes only `href` from next-themes' `resolvedTheme`), or
  the plain inline script in `declare.md` for sites without React. The site's CSP must allow
  inline scripts, which any site running next-themes already does.
- A site served under a sub-path (GitHub Pages project sites) uses relative icon paths: a
  root-absolute `/icon-light.png` 404s there.

## 6. Verify in a real browser

Serve the built site (or the dev server) and, in a real browser (DevTools or your agent's browser
tools):

1. Fresh tab, load the page: `document.querySelectorAll('link[rel="icon"]')` returns **exactly
   one** element, with the href matching the stored theme. The server HTML has no `rel="icon"`
   link at all and does carry the creator script.
2. Toggle the site's theme: the same element's `href` changes in place; still one element.
3. A second route: still one element.
4. Console clean on a fresh tab. (A dev-only "Encountered a script tag while rendering React
   component" seen after editing the component is Fast Refresh remounting it, not a bug.)

To learn which icon a browser actually picked between candidates, DevTools is not enough (it
often records no favicon fetches). Run `$S/which-icon.sh <dir>`: it serves the directory with
`http.server` and tails the access log; give each candidate a distinct query string and the log
names the winner. This is how rule 3 was established.

## 7. Ship and record

Asset-only changes are drop-ins. After the deploy, curl the live PNGs and `cmp` them against the
repo (byte-identical or it did not ship), and curl the live HTML for the declaration. Record the
ship in the project's own notes, with the colors and the check output.

## Files

- `scripts/render.py`: mark to PNG (transparent or plated, inset), headless Chrome.
- `scripts/check.py`: pixel assertions on a PNG, stdlib decoder, non-zero exit on a miss.
- `scripts/sheet.py`: the approval sheet; `--candidates` for the Apple inset comparison.
- `scripts/which-icon.sh`: the fetch-log rig (which icon did the browser choose?).
- `references/theme-favicon.tsx`: the Next/React component, as shipped in production.
- `references/declare.md`: declaration recipes for Next App Router and plain HTML, Astro, Vite.
- `references/findings.md`: the measured evidence behind the rules, with dates.
