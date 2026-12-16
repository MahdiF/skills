---
name: logo-lab
description: "Design a logo or mark two ways: parallel SVG specimen sheets built in code, or numbered concept sheets from an image model on fal.ai, vectorized after. Every option judged at favicon, app-icon and lockup sizes. Use for logo ideas, a new logo, a rebrand, favicon options, or re-tuning a mark."
---

# logo-lab: logo options, judged where a logo has to live

Two ways to get candidates, one way to judge them. **In code**, agents draw a handful of marks as
SVG specimen sheets: precise, already vector, tunable by one number. **With an image model**, a
generated sheet holds 16 numbered concepts for a few cents: wide, surprising, then vectorized.
Either way every option is judged in a 16px browser tab, as an app icon, in one color and beside
the name, because a mark that muddies in a tab strip has failed, however handsome at 200px.

For pages, screens and components, use **design-lab**. To turn the kept mark into a favicon set,
use **favicon-kit**.

## 0. Pick the method

Ask first, in one question, unless the request already says:

> Code or an image model? **Code:** about 5 directions, drawn as SVG by parallel agents; slower,
> already vector, easy to tune. **Image model:** 16 or 32 numbered options from fal.ai (a key and a
> few cents per sheet); broader and more surprising, then the pick is vectorized. **Both:** a
> sheet first for breadth, then code to refine the favorites.

- No `FAL_KEY` in the environment: the code method, and say why in one line.
- A mark that exists and needs tuning: the code method.
- "Ideas", "options", "explore", with no taste yet: recommend the image model.

## 1. Scope it

- **Product** (one line + domain), **how many** (code: default 5, at most 6 per lab; image: one
  sheet of 16 per round) and **the spread**: divergent (each option a different metaphor AND a
  different construction family, the default) or convergent (a family around one anchor mark).
- **Motion?** Code method only, and only if the brand has a live surface (an animated launcher, a
  hero): calm, alive every few seconds, never a spinner.
- Lab home: `<project>/design/logo-lab/` (with both methods, the code lab goes in its `code/`
  folder).

## 2. Ground the brief (both methods)

- **Product truths** (5 to 8 bullets from the repo, checked against the code) feed **metaphor
  mining**: about 10 candidate metaphors for what the product *does* (for a sensing product named
  after a weather probe: probe, sonar ping, radar sweep, beacon, balloon). Divergent: one metaphor
  per option, and no two from the same construction family (stroke, solid pictogram, letterform,
  figurative, instrument, geometric): two tide curves are one option twice.
- **The bar to beat.** If the project has a mark that already works (its own, or a sibling
  product's) and a current placeholder, name them with WHY the good one works (few solid shapes,
  one flat color, a literal product metaphor, no thin strokes, unmistakable at 16px). With no
  files, write the same standard in words. Borrow principles, never forms.
- **Anti-cliché guards, written INTO each prompt**: name the failure reads an option risks and
  require the design to defeat them: **wifi/RSS** (any dot-plus-arcs), **map pin**,
  **avatar/person** (circle over mass at small sizes), **lamp/router**, **generic
  circle-with-a-dot**, plus the ones this product's domain invites. A cliché read fails the mark
  regardless of craft (one exploration lost 3 of 10 directions to this).
- Brand color for light plus a lifted one for dark, and "must also work in pure black and white".

## 3. Make the candidates

- **Code:** `references/code.md` (the lab, the prompts with `references/contract.md`, the
  parallel agents, the checks).
- **Image model:** `references/image.md` (picking a model live, the sheet prompt, the cost and a
  yes before every batch, the review page), then `references/vectorize.md` for the pick.

## 4. Judge and hand over

The **16px view is the decision artifact**: the code method's chip contact sheet
(`assets/chipshot.mjs`), the image method's shortlist row on the review page. Send the link with
the primary and runner-up linked (`?v=N` in the code lab, `?o=N` on the review page) and a table:

| # | Mark | Axes | When it wins | Its cost |
|---|---|---|---|---|
| 1 | «name» | «axes» | «one line» | «one line» |

Then a recommendation naming a primary and a runner-up with the failure reads observed. Then stop:
choosing is the user's.

## 5. Keep

- **Two files, both in `currentColor`:** `mark.svg` (the full form) and `mark-small.svg` (the
  designed 16px form). The code method exports them (`code.md` §5); the image method vectorizes
  first (`vectorize.md`).
- **Rebuild it in the repo** as a real component from the same geometry (the design decisions
  transfer; the specimen's code does not). **Recompute the favicon stroke to the spec below: never
  carry a display-size stroke into an icon** (a shipped mark once carried 0.86px effective that
  way; the fix was measured, not guessed).
- **The favicon set:** favicon-kit, from those two files.
- Keep the lab: a `README.md` in it (the options, the kept mark and where it shipped, the favicon
  numbers as measured, for the image method the model, prompts and cost from the ledger), linked
  from the project's docs. If the project uses git, commit it with a mockups-only note.

## The favicon stroke spec (measured, 2026-07-31)

- **1.0px at 16px is the failure zone, not the safe minimum**: it splits across two pixel rows at
  half coverage and renders gray. **Floor 1.25px, target 1.40px** at 16px (2.10 units on a 24
  viewBox, 2.80 on a 32). Any scale transform multiplies stroke: recompute after scaling.
- **Stroke ramps up as the mark shrinks** (a small-size boost param); linear scaling lands under
  the floor.
- **Dark tab strips need more weight than light**, or a lifted color in its own icon file
  (favicon-kit swaps the two with the site's theme).
- **The ceiling is per-mark geometry**: close-parallel strokes clog by about 1.75px; well-separated
  ones carry 1.83px and up. Never copy stroke between marks.
- **Below about 20px, fewer elements beats thicker ones**: a deliberate simplified small form,
  shown in the ladder, never silent.
