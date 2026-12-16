# Candidates from an image model (fal.ai)

Breadth and surprise: one generated sheet holds 16 numbered concepts, so two sheets give 32 options
for a few cents, and the clever one (a letter that is also a heart, a shape with a second reading)
usually comes from the model, not the brief. The price is precision: what comes back is a picture,
so the pick gets vectorized afterward (`vectorize.md`).

Lab home: `<project>/design/logo-lab/`: the review page is its `index.html`, beside `prompts/`,
`sheets/` and `vector/`. With both methods, the code lab goes in its `code/` folder.

## 1. The key

The scripts read `FAL_KEY` from the environment, nothing else. If it is not set, say so, point to
https://fal.ai/dashboard/keys, and offer the code method instead. Never print the key, never write
it to a file, never put it in a command the user will see.

## 2. Pick the model

`node <skill>/assets/fal.mjs models` lists fal's live text-to-image models, newest first, and names
three for logo sheets (one per provider): models that render text (the sheet carries numbers and the
wordmark), draw flat vector-like art, and allow commercial use. Show the user those three with one
line each and the "writes SVG directly" list, recommend one, and let them name any other. Models
change monthly; never pick from memory.

`node <skill>/assets/fal.mjs schema <endpoint>` prints that model's exact inputs (sizes, quality,
background, output format). Use what it says, not what a similar model took.

## 3. Write the sheet prompt

One prompt per sheet, saved as `prompts/r1.txt`. Its layout is what the review page cuts, so keep
the frame exactly; everything in «» is yours:

> A professional logo exploration presentation sheet: a perfectly even 4x4 grid of 16 square tiles
> separated by thin light-gray hairline gutters, on a «warm off-white (#FAF8F7)» background. Each
> tile shows ONE distinct logo concept for "«name»", «one line: what the product is and who it is
> for». Every tile has a small bold ID number in its top-left corner in «ink hex», in a plain
> sans-serif: «01» through «16», reading left to right, top to bottom. No other captions or labels.
>
> Brand palette: «brand color» as the brand color and «ink» for the wordmark. Flat vector, no
> gradients, no shadows, no 3D, no mockups. Each tile shows the symbol large and centered, with the
> wordmark "«name»" (spelled exactly «n-a-m-e») small underneath. Avoid «the anti-cliché guards».
>
> Row 1: «01» - «one concept per line, each a different metaphor or construction» ... Row 4.
>
> Style: clean, modern, premium brand-identity presentation, sharp vector edges, consistent scale
> across tiles, all text spelled correctly.

Write the 16 concepts from the metaphor mining in SKILL.md §2: different metaphors, different
construction families, a few wordmark-only tiles (list their numbers in `wordOnly`).

**Round 2** (after the user has starred favorites): number on from 17. Rows 1 and 2 are
favicon-first: "one or two solid, chunky shapes, no thin lines, no small details, readable at 16
pixels; also show a tiny 32px preview of the symbol on a small rounded «brand» square, bottom-right
of the tile" (set `"chips": [17, 24]` for that sheet). Rows 3 and 4 riff on the favorites.

## 4. The cost, then a yes

`node <skill>/assets/fal.mjs price <endpoint>` gives fal's pricing unit. A per-image price is exact.
A token- or compute-billed model has no per-image price: read its page for the size and quality you
chose, and give a range (an edit with reference images also pays for every image it reads). Before
each batch, tell the user the model, the count, the size and quality, and the total range, and
wait for a clear yes. A new batch, a new model or a bigger count asks again.

## 5. Generate

```
node <skill>/assets/fal.mjs run <endpoint> --prompt-file prompts/r1.txt --out sheets/r1 \
  --set 'image_size={"width":2048,"height":2048}' --set quality=high
```

A square 2048px sheet gives 512px per option. The image lands as `sheets/r1/r1-01.png` (the
extension follows what the model returns), and every request gets a line in `sheets/ledger.md`
(time, model, inputs, files, request id). Look at the sheet yourself before the user does: a wrong
spelling, a merged tile or a missing number is cheaper to catch now. **Crop before you pay again:**
a variation of one tile is a new round only when it needs a new idea.

## 6. Review

Copy `assets/review.html` to `<lab>/index.html` and `assets/serve.mjs` next to it, and write
`<lab>/review.json` (its fields are in the page's header comment: name, wordmark, colors, each
sheet's path such as `sheets/r1/r1-01.png` with its grid and first number, `wordOnly`, a two-word
name per option). Serve it (`node <lab>/serve.mjs 8750`; a phone needs this machine's LAN or Tailscale address
after the port) and open it. The page cuts every option out in the browser and shows it in tabs
at real 16 and 32px on light and dark, as an app icon, in one color and beside the name; stars
build a shortlist shown side by side at 16px.

Check every cut in the grid before you send the link: a kept wordmark means that tile belongs in
`wordOnly` or the tile drew its symbol in two bands; a lost part means the model crowded the tile.

Judge as in SKILL.md §4, then vectorize the pick (`vectorize.md`).
