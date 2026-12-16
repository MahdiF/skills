---
name: design-lab
description: "Explore up to 6 design directions for a page, screen or component as parallel agent-built mockups in one flip-through viewer (divergent or close variations). Use for \"design directions\", \"N variations\", \"design lab\"."
---

# design-lab: parallel design directions in one flip-through viewer

N agents each build a **complete, different** direction as one self-contained HTML mockup, in
parallel. One viewer flips between them so they are judged against each other, full size, in
context. The user picks; the winner is then built for real in the project. Mockups never ship.

What it adds over a single-agent prototype: whole pages, not only components; directions built in
parallel; every brief grounded in the product's real facts, a different taste reference per
direction and one shared brand asset; a checklist each mockup must pass; and the lab is kept as
the record of what was weighed. For logos and marks, use **logo-lab** (the same viewer in code, or
numbered sheets from an image model). Built for Claude Code's parallel background agents; a tool without them builds the
directions one after another, same prompts, same lab.

## 0. Scope it

- **What** (landing page, screen, component, email), **which project**, **how many** (default 5,
  at most 6) and **the spread**:
  - **Divergent** (default): completely different directions.
  - **Convergent**: close variations on one chosen direction, usually round 2 ("riff on 2").
    Hold its structural signature; give each sibling one or two named axes (weight, warmth,
    density, geometry, motion). Keep one sibling as the anchor itself, untouched.
- **Every direction names its axis**: the one thing that sets it apart, in 2 to 4 words. Pick the
  axes before spawning so no two collide; two directions on one axis are one direction twice.
- A **component** (popover, menu, toast, card, form) is shown full size inside a mock of its real
  page, never on a blank canvas: `references/contract.md` §3 and `assets/component-pack.html`.
- Lab home: `<project>/design/<slug>-lab/`. One lab per exploration; round 2 gets its own folder.

## 1. Install the lab

1. Copy `assets/shell.html` → `<lab>/index.html` and `assets/serve.mjs` → `<lab>/serve.mjs`;
   make `<lab>/variants/` and, for real images, fonts or video, `<lab>/assets/`.
2. Edit the `EDIT PER PROJECT` block in `index.html`: `LAB_NAME` and one `VARIANTS` entry per
   direction (`file`, `name`, `axis` now; `wins` and `cost` as each agent reports).
3. **Serve it** (required: the viewer reaches into each variant's frame, which browsers allow only
   from one http origin): `node <lab>/serve.mjs 8744`, any free port (Node 18 or later, no
   installs), through your tool's preview server if it has one. It answers on this machine only;
   to review on a phone, add an address of this machine after the port (a Tailscale or LAN IP:
   `node serve.mjs 8744 $(tailscale ip -4)`), never 0.0.0.0. It serves only the lab folder, so
   copy real assets into `<lab>/assets/` and give agents relative paths. Any static host works
   too.
4. Open it once: unwritten variants show "not generated yet" and are struck through in the pill.
   The console's only errors are 404s for those files (the viewer checks each one).

**The viewer:** a pill at the bottom with each variant's name, R to replay, and a menu with widths
(Fit, 1280, 768, 390), Compare (axis, when it wins, its cost) and Hide. Keys work inside the design
too, never while typing: ← → and 1 to 6 flip, R reloads the visible variant so its entrance plays
again, H hides the pill. `?v=N` links a variant and follows every flip. Every variant is preloaded,
so a flip is instant; hidden variants are paused (animation frames held, animations and media
paused), so press R to watch one's entrance.

## 2. Ground the brief (before any prompt)

- **Product facts**: 5 to 8 bullets from the repo's docs, each checked against the code when the
  page shows it working (a limit, a count, what a tap does): docs drift, code doesn't. Agents
  never invent claims. (Learned the hard way: a brief took "ten hearts" from a README as ten per
  visitor; the code said ten per design, and two of three directions built the wrong mechanic.)
- **Taste**: one anchor reference per direction, chosen to span light and dark, serif and sans,
  type-led, product-led and motif-led, plus one humanist counterpoint. If a design-reference
  skill or library is installed (a `design-refs` skill, a folder of screenshots), pull from it;
  otherwise use references the user names, or pick well-known sites and write each one's recipe
  in concrete values. Either way the agent gets the recipe in words, plus the image if there is
  one.
- **Brand DNA**: one real asset every direction carries (a logo, a motif, a palette), so the
  directions differ in aesthetic but stay one product.
- **Floors as budgets, not adjectives**: minimal, generous whitespace, light on copy. Headline
  ≤12 words, subhead ≤25, feature blurbs one line, no paragraph over 2 sentences, no section over
  ~40 words of body. A direction whose energy would come from more elements gets it from color,
  scale or one kinetic moment instead.

## 3. Write the prompts

Fill the template in `references/contract.md` §2 for each direction. Every prompt is fully
self-contained: agents share nothing.

## 4. Spawn

One agent per direction, in parallel, in the background, at high effort (design work rewards
it). While they run, set up the roster and the server. Don't poll: each agent's completion
arrives on its own.

## 5. Verify each variant as it lands

Run the checklist in `references/contract.md` §4 in the viewer. **Fix small issues directly in the
file** (overflow, a target under 44px, a nav label that wraps) with a why-comment, instead of
respawning. Copy the agent's axis, when it wins and its cost into its `VARIANTS` entry.

## 6. Hand over

Post the URL (and a phone link, if served for one), the keys, and the table, the same one
Compare shows:

| # | Variant | Axis | When it wins | Its cost |
|---|---|---|---|---|
| 1 | «name» | «axis» | «one line» | «one line» |

Then stop: flipping and choosing are the user's. Never pre-pick in the table; asked for a pick, give
one with a reason rooted in the product, not taste alone.

## 7. Keep or riff

- **"Keep 2"**: build that direction for real in the repo, as real components in the project's
  stack, from the variant file (the design decisions transfer; the mockup's code does not). Keep
  the lab: note the kept variant on its `VARIANTS` entry and in the project's plan or progress doc.
- **"Riff on 2"**: a convergent round (§0) in a new lab folder, anchored on that variant.
- If the project uses git, commit the lab with a mockups-only note and the table.
