# The mark contract and the agent prompt

What a **mark variant** contains (§1 to §3), the prompt that carries it to each agent (§4) and the
checklist the lead runs as each variant lands (§5). Proven on a 17-variant logo exploration
(2026-07-31) that shipped.

## 1. The specimen harness (every variant renders ALL of it, in this order)

The fixed spine that makes marks comparable. The only prose is one rationale line under the hero,
≤20 words; every other text is a label of ≤4 words. A specimen sheet from a top identity studio,
not a landing page.

1. **HERO**: the mark at ~200px, nothing competing (animating, if motion is on).
2. **SIZE LADDER**: 128 / 64 / 32 / 24 / 16 px, one baseline-aligned row, labeled, static. A
   two-size system shows full and simplified pairs at 32/24/16.
3. **FAVICON TEST**: 16px and 32px in realistic browser-tab chips on a LIGHT strip and a DARK
   strip (class the strips `strip light` and `strip dark`, each chip `tab`: the pixel check finds
   them by these names). The make-or-break section; show the effective stroke in device px as a readout.
4. **APP ICON**: on a light and a dark home-screen tile, at ~60px and ~120px; the mark holds
   centered with real margins.
5. **REVERSED**: white out of a solid brand tile, white on near-black, one-color black on white.
6. **LOCKUP**: beside the wordmark, optically aligned and sized (cap height, not bounding boxes).
7. **IN CONTEXT**: a browser tab strip, a sidebar avatar, a phone header or tab bar at real
   scale, plus ONE product surface if the brand has one (an app's floating launcher button, a
   live widget).
8. **CONSTRUCTION**: the mark over its geometric grid in a hairline, behind an in-page toggle;
   for minimal marks the ratios ARE the design, so show them.

Each direction may give ONE section extra weight where its story lives (say which in the prompt).

## 2. The mark contract

1. **One JS builder draws the mark from one `params` object** at the top of the script, with a
   comment per entry: every radius, weight, gap, angle and count is a named param. One builder
   feeds EVERY instance, so a change to `params` updates them all.
2. **Unique element ids per instance**: clipPaths, filters and gradients with duplicate ids
   silently break some of the 15 to 20 instances on a page. Suffix with a counter.
3. **Small sizes are designed states, not scaled ones**: a small-size stroke boost param and,
   where the direction needs it, an honest redrawn small form shown in the ladder.
4. **Stroke is set from JS or CSS, never `var()` in an SVG presentation attribute** (it never
   resolves there).
5. **Porting a loved mark**: keep the literal source `d` strings in a header comment and behind an
   in-page "Faithful original" toggle for an honest A/B; fit the params numerically to the source
   and report RMS and worst-case deviation; the source file is READ-ONLY.
6. Self-contained HTML, CSS and JS inline, fonts by `<link>` (self-hostable families), no
   frameworks. Responsive 390 → 1600px with no horizontal scroll (`overflow-x: clip` on body). No
   console errors. Targets ≥44px. Never auto-focus anything.

## 3. The motion grammar (when marks animate)

- Cycle: **idle ~4s → ONE movement ~1.4s → settle.** Alive and calm; a logo, never a spinner.
  Pick the movement that suits the geometry (travel when endpoints sit on a ring; drift when a
  flow passes through an aperture, accumulating phase so there is no snap-back).
- **Only the hero and the product-surface mock animate**; ladder, chips, app icon and lockup are
  static. Every movement rests at the designed still form.
- Paint one frame at init even when `document.hidden`, pause while hidden, one static frame under
  `prefers-reduced-motion`.
- **Clamp the per-frame time step** (`dt = Math.min(dt, 50)`) in any loop that accumulates phase:
  the viewer pauses hidden marks and resumes them on show, and an unclamped first frame lurches.
- The rest of the page keeps UI motion quiet: presses answer with `scale(0.97)` over 160ms,
  enter and exit on `cubic-bezier(0.23, 1, 0.32, 1)`, nothing over 300ms, never `ease-in`,
  `transform` and `opacity` only, hovers behind `@media (hover: hover) and (pointer: fine)`.

## 4. The agent prompt

```
You are designing ONE standalone logo direction for «product, one line, incl. domain». It is
variant «i» of «N» («completely different directions» | «a family around «anchor»»); yours is
"«direction name»": «one-line idea». It will be judged beside the others in a flip-through viewer.
Output exactly ONE file: «abs path».

ISOLATION: write ONLY that file. No other file, no git, no servers, no browser tools. You MAY Read
any file; «source dirs» are READ-ONLY.

## Product facts (ground everything; never invent claims)
«5 to 8 bullets» · brand name exactly "«name»" · brand color «hex» (light) / «hex» (dark); must also
work in pure black and white. No tagline inside the mark.

## The bar to beat
«With files: "Read «path to a mark that works»: study WHY it works (solid shapes, one color, a
literal product metaphor, no thin strokes, unmistakable at 16px). Borrow the principle, never the
form. The placeholder to beat: «path». Must not read as 'that, but tidier'."
Without files: the same standard in words.»

## The specimen harness (build ALL of it, in this order)
«§1 verbatim, with the product surface named»

## Your direction: «name»
«2 or 3 sentences: the idea and its construction discipline.»
THE TWIST that makes it «product»'s: «the one move».
Anti-cliché guard: it must NOT read as «the real risks: wifi/RSS · map pin · avatar · lamp/router
· generic circle-with-dot · the domain's own clichés»; defeat them STRUCTURALLY.
«Divergent: push two axes deliberately and name them.» «Convergent: hold «signature»; you own
only «axis 1», «axis 2».»

## The mark contract
«§2 verbatim» «If porting: the literal source geometry pasted in.»

## Motion «omit if static»
«§3 verbatim, with the animated instances named»

## The favicon spec
«the favicon stroke spec from SKILL.md, verbatim»

## Quality bar
Judged by «who», sharp and minimal. The most important test is the 16px favicon on BOTH tab
strips: if the mark muddies there, the direction has failed.

Final message, five bullets: the mark in one line · the axes you pushed · when it wins (one line)
· its cost (one line) · «the fit RMS if porting, and» anything unfinished.
```

## 5. The checklist (per variant, as it lands)

- [ ] All specimen sections present; no console errors; no horizontal scroll at 390px (resize
      first: browser panes can report `clientWidth: 0` unresized).
- [ ] **Chip check** (`assets/chipshot.mjs`): the real 16px chips at `deviceScaleFactor: 1`,
      magnified about 12×, judged by painted pixels. Effective stroke ≥1.25px, ~1.40px target.
- [ ] **Motion check** (`assets/anim-check.mjs`): more than 1 distinct SVG state over ~11s;
      exactly 1 under reduced motion. Never screenshot-diff headless Chrome for motion.
- [ ] In the viewer, flip away and back: the hero stops while hidden and resumes without a lurch.
- [ ] Reversed tiles actually show the mark (a mark class that sets `color` on itself overrides
      the tile's color: 3 of 17 instances vanished this way in one lab).
- [ ] Cliché read-test at 16px: squint, name what it reads as, compare against the guard list.
