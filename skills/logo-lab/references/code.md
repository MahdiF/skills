# Candidates in code (parallel SVG specimen sheets)

Precision and tuning: N agents each build one mark as a **complete specimen sheet** (one
self-contained HTML file), in parallel, flipped through in one viewer. Each mark is drawn by one JS
builder from a `params` object at the top of its file, so every instance (hero, size ladder,
favicon chips, app icon, lockup) is the same drawing, and re-tuning is one edit: "heavier stroke at
16px" changes one number. The output is already vector.

Built for Claude Code's parallel background agents; a tool without them builds the directions one
after another, same prompts, same lab.

Lab home: `<project>/design/logo-lab/` (with both methods, its `code/` folder).

## 1. Install the lab

1. Copy `assets/shell.html` to `<lab>/index.html` and `assets/serve.mjs` to `<lab>/serve.mjs`;
   make `<lab>/variants/`, and `<lab>/assets/` for any real file the marks need.
2. Edit the `EDIT PER PROJECT` block in `index.html`: `LAB_NAME` and one `VARIANTS` entry per
   direction (`file`, `name` and `axis` now; `wins` and `cost` as each agent reports). The pill
   shows each `name`.
3. **Serve it** (required: the viewer reaches into each variant's frame, which browsers allow
   only from one http origin): `node <lab>/serve.mjs 8744`, any free port, Node 18 or later, no
   installs. To review on a phone, add an address of this machine after the port (a Tailscale or
   LAN IP), never 0.0.0.0. Any static host works too.

**The viewer:** a pill at the bottom with each mark's name, R to replay, and a menu with widths
(Fit, 1280, 768, 390), Compare (axis, when it wins, its cost) and Hide. ← → and 1 to 6 flip, R
reloads the visible variant so its motion starts again, H hides the pill. `?v=N` links a variant.
Hidden variants are paused, so a flip is instant and only the visible mark animates.

## 2. Write the prompts

Fill the template in `contract.md` §4: the specimen harness, the mark contract, the motion grammar
and the favicon spec, plus per direction a construction discipline, THE TWIST that makes it this
product's, and two axes the agent deliberately pushes (copied into `axis`; its report's **when it
wins** and **its cost** fill `wins` and `cost`). Every prompt is fully self-contained: agents share
nothing.

## 3. Spawn

One agent per direction, in parallel, in the background, at high effort (design work rewards it).
Isolation in every prompt: write ONLY your one file, no git, no servers, no browser tools; source
files being ported are READ-ONLY. While they run, set up the roster and the server. Don't poll:
each completion arrives on its own.

## 4. Verify as each lands

The checklist in `contract.md` §5, with four scripts in `assets/` (Node; they need
`playwright-core`, found in the current project or installed once outside it with
`npm i --prefix "${TMPDIR:-/tmp}/logo-lab-pw" playwright-core`, and drive the Chrome or Chromium on the
machine, `CHROME=` overrides):

- `shoot.mjs`: a full-page PNG per variant, for a screenshot pass.
- `chipshot.mjs`: screenshots the **real 16px favicon chips** at `deviceScaleFactor: 1` and
  builds a magnified contact sheet. **Judge painted pixels, never DOM stroke-width** (probes read
  the clipPath circle when the ring is a `<path>`; `getComputedStyle` returns `1` when nothing set
  it).
- `anim-check.mjs`: motion over real wall-clock time (more than one state while visible, exactly
  one under reduced motion), no horizontal scroll, no console errors.
- `export-mark.mjs`: used when a mark is kept.

Fix small defects in the file with a why-comment; respawn only for rebuilds.

## 5. Tune and export

Tuning is by asking ("tighten the gap", "bolder at 16px"): edit the mark's `params`, reload with R.

`node assets/export-mark.mjs <lab>/variants/NN-name.html <out-dir>` writes `mark.svg` (the full
form, its viewBox trimmed to the drawing) and `mark-small.svg` (the designed 16px form, on its own
grid), standalone, drawn in `currentColor`, ids made unique. favicon-kit takes them as they are.
