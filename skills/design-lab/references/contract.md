# The variant contract and the agent prompt

§1 is what every variant file must meet, §2 the prompt that carries it to each agent, §3 the
component pack, §4 the checklist the lead runs as each variant lands.

## 1. The variant contract (every variant, every prompt, verbatim)

**The file**
- ONE self-contained HTML file in `variants/`: CSS and JS inline, no frameworks, no CDN JS. Fonts
  may load from Google Fonts or Fontshare `<link>` (self-hostable families only). It renders the
  design when opened directly.
- Images, fonts and video load only by relative paths inside the lab (`../assets/…`): the lab
  server serves nothing outside its folder, so a repo path 404s.
- Every visual decision is a CSS custom property on `:root` (colors, type, spacing scale, radii,
  section padding), used through `var()`, so a change asked for later is one line.

**Taste floors**
- Minimal, generous whitespace, light on copy, held to the word budgets in the prompt.
  Whitespace takes the space freed by cut copy; sections don't close up to fill it.
- Responsive 390 → 1600px with **no horizontal scroll at any width** (`overflow-x: clip` on body;
  `hidden` still allows a programmatic sideways scroll).
- Targets ≥44px, inputs ≥16px. Keyboard-accessible. No console errors.

**Behavior**
- **Never auto-focus a field.** A design may open its component once on its own (~600ms after
  load) but focus stays put: a focused field swallows the lab's flip keys and pops a phone keyboard.
- **Canvas or WebGL:** paint one frame at init even when `document.hidden` (a background pane
  otherwise screenshots black), pause the loop while hidden, one static frame under reduced motion,
  a CSS fallback if the context fails.

**Motion floor** (a direction may go further, never below)
- Every press answers: `:active` → `scale(0.97)` over 160ms (0.95 on small icon buttons).
- Curves: enter, exit, press and popovers on `--motion-out: cubic-bezier(0.23, 1, 0.32, 1)`;
  movement across the screen on `--motion-in-out: cubic-bezier(0.77, 0, 0.175, 1)`. Never `ease-in`
  on UI. (Not `--ease-out`: Tailwind 4 reserves it.)
- UI under 300ms, exits faster than entries: hover 150ms, popover 200 in / 150 out, dialog 250 in /
  150 out. Popovers grow from their trigger from `translateY(±4px) scale(0.96)`; nothing starts
  from `scale(0)`. Animate `transform` and `opacity` only, with transitions (interruptible).
- At most one kinetic moment per direction, tied to the offer or the brand, and it plays once. No
  ambient loops on tool chrome. Keyboard navigation doesn't animate.
- Hovers behind `@media (hover: hover) and (pointer: fine)`. Reduced motion keeps the fades and
  drops the movement; never a global kill.

## 2. The agent prompt

One per direction. Fill every `«…»`; drop the «COMPONENT ONLY» block for a page.

```
You are designing ONE standalone design variant for «product, one line, incl. domain». It is
variant «i» of «N», «completely different directions | close variations on «anchor»»; yours is
"«direction name»": «one-line aesthetic». It will be judged beside the others in a flip-through
viewer. Output exactly ONE file: «abs path». Write only that file.

## Product facts (ground all copy in these; never invent a claim, number or feature)
«5 to 8 bullets from the repo docs, checked against the code»
«brand rules: exact product name, footer line, naming don'ts»

## Required sections (order and interpretation are yours)
«nav · hero + CTA · product demo · features · how it works · footer, adjusted to the artifact»
«CTA: fake submit → inline success state, exact copy»
«Word budgets: headline ≤12 words · subhead ≤25 · feature blurbs one line · no paragraph over 2
sentences · no section over ~40 words of body»

«COMPONENT ONLY: ## Where it lives
Copy «abs path to assets/component-pack.html» as the start of your file. Restyle its mock page to
«the real page: header, trigger place and size, content (real images in «lab»/assets/)». Replace
the example popover with your direction; keep `autoOpenOnce` and `bindTrigger` as they are.
Fake submit: «states + exact copy».»

## Brand DNA (required in every direction)
«the shared asset and the real file to Read; anything the page loads is in «lab»/assets/»

## Your direction: «name»
Your axis: «2 to 4 words», the one thing that sets you apart from the other «N−1». Push it; hold
the rest to the shared floors.
Anchor taste: «abs path to reference image(s), if any: view them». Its recipe: «6 to 10 lines of
principles with concrete values».
THE TWIST that makes it «product»'s: «the one move».
Borrow principles, never layouts. Mutate at least two axes from the anchor and name them.
«Convergent: hold «signature» constant; you own only «axis 1», «axis 2».»

## The contract
«§1 verbatim»

## Quality bar
Judged by «who», with «their taste in a line». No lorem ipsum, no emoji in copy. It should feel
like a real site by a top studio.

No browser tools, no servers: just write the file (you may Read any repo or reference file).
Final message, five bullets: the direction in one line · its axis · when it wins (one line) · its
cost (one line) · the brand-DNA take and anything unfinished.
```

## 3. The component pack (when the subject is a small UI piece)

A component is judged where it lives: full size, inside a mock of its real page, beside the real
primary action, never floating on a blank canvas. `assets/component-pack.html` is the start of
each such variant: a restyleable mock page, an example popover that meets the motion floor, and
two helpers to keep as they are. `autoOpenOnce(open)` opens the component once ~600ms after load
without moving focus. `bindTrigger(trigger, panel, …)` toggles on click; Esc and a click outside
close it and return focus. The mock page is quiet scenery, shared in spirit across directions;
real thumbnails and copy from the repo where they exist (copied into `<lab>/assets/`), plain blocks
where they don't.

## 4. The checklist (in the viewer, as each variant lands)

- [ ] Loads with no console errors from the variant (the viewer's 404 checks for unwritten
      variants don't count) and no broken images; its fonts loaded.
- [ ] `scrollWidth <= clientWidth`, and a programmatic `scrollTo(500, 0)` stays at 0.
- [ ] After load, the variant's `document.activeElement` is `BODY`, and a flip key pressed inside
      the design still flips.
- [ ] The CTA's fake submit validates and shows the success state.
- [ ] At 390px (menu → 390): no overflow, targets ≥44px, nav labels don't wrap.
- [ ] Canvases not black while hidden (screenshot to prove it).
- [ ] Motion spot-check: presses answer, popovers grow from their trigger, reduced motion keeps
      only fades.
- [ ] A screenshot pass: it looks designed, not broken.
- [ ] Its axis, when it wins and its cost are in its `VARIANTS` entry.
