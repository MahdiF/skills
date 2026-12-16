# Vectorizing the pick

A generated option is a picture. Before it can be a favicon, a component or a file a designer
opens, it has to become a few clean paths. Three routes, cheapest first.

## A. Rebuild it as geometry (the default for marks of a few solid shapes)

1. Save the cut option and look at it closely:
   `node <skill>/assets/fit-check.mjs <lab> <id> --save-cutout <lab>/vector/<id>.png`
2. Name its construction in one sentence, the way a designer would draw it: two capsules
   unioned into a V; a circle cut by a rising curve; a rounded square with a heart knocked out.
   Models draw near-symmetry and near-circles; the rebuild makes them exact.
3. Write the SVG from those primitives on a clean grid: round numbers, real radii, one `<path>`
   or a few shapes, `fill="currentColor"`, a viewBox trimmed to the drawing.
4. Score it and look at the overlay:
   `node <skill>/assets/fit-check.mjs <lab> <id> <lab>/vector/mark.svg --out <lab>/vector/overlay.png`
   Gray is where both paint, red is what the rebuild misses, blue is what it adds. 96% and up is a
   faithful rebuild (a heart-shaped V rebuilt as two capsules scored 97.0% against its render).
   Lower on purpose is fine when the rebuild corrects the model's wobble: say so.

## B. A vectorizing model (texture, brush strokes, many small shapes)

`node <skill>/assets/fal.mjs models --category image-to-image --q vector` lists them live (a
recent list had a $0.04-per-image vectorizer, a cent-scale one and a model that splits an image
into SVG layers). Price and a yes first, then send the cutout:

```
node <skill>/assets/fal.mjs run <endpoint> --image <lab>/vector/<id>.png --out <lab>/vector/<id>-model
```

Then clean what comes back: drop background rectangles, merge same-color shapes, turn the main
color into `currentColor`, trim the viewBox, and score it with fit-check like route A. A
vectorizer traces every wobble; route A is usually cleaner when the mark allows it.

## C. Hand it to the code method

When the user wants to push the pick (a bolder small form, motion, a sibling family), it becomes
the anchor of a convergent code lab: one direction is "faithful to option «id»", the others each
push one named axis. `code.md` runs it.

## Then, whichever route

- **A small form for 16px** when the full form muddies there: fewer elements, thicker joins
  (the favicon spec in SKILL.md). Score it against nothing; judge it in the review page's tabs.
- **Export:** `mark.svg` (full form) and `mark-small.svg` (16px form), both in `currentColor`.
- **Favicon:** favicon-kit takes them as they are (`render.py --svg-file`).
