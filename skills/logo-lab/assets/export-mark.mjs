// export-mark.mjs: turn the kept variant's mark into standalone SVG files.
//
//   node export-mark.mjs lab/variants/03-name.html out-dir/
//
// Writes out-dir/mark.svg (the full form: the 128px instance of the size ladder, its viewBox trimmed
// to what it draws) and out-dir/mark-small.svg (the designed small form: the 16px instance, on its
// own pixel grid). Each file:
//   - draws in currentColor (the mark's main color becomes currentColor; any other color stays),
//   - carries every computed presentation property as an attribute (no CSS, no classes),
//   - has its ids renamed so two marks on one page never collide, references updated,
//   - inlines any <use> target that lived outside the instance,
//   - is captured under reduced motion, so it is the designed still form.
// favicon-kit's render.py --svg-file takes these files as they are.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch, fileUrl } from "./browser.mjs";

const [file, outDir] = process.argv.slice(2);
if (!file || !outDir) { console.error("usage: node export-mark.mjs <variant.html> <out-dir>"); process.exit(1); }
mkdirSync(outDir, { recursive: true });

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(fileUrl(file), { waitUntil: "load" });
await page.waitForTimeout(1200);

const result = await page.evaluate(() => {
  const PROPS = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-linecap",
    "stroke-linejoin", "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset", "opacity", "clip-rule"];
  const svgs = [...document.querySelectorAll("svg")].filter((s) => !s.parentElement?.closest("svg")); // top-level only
  const at = (px) => svgs.find((s) => Math.round(s.getBoundingClientRect().width) === px && getComputedStyle(s).display !== "none");
  const isColor = (v) => v && v !== "none" && !/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(v) && v !== "transparent";

  function exportOne(svg, trim) {
    if (!svg) return null;
    const clone = svg.cloneNode(true);
    // inline <use> targets that live outside this instance
    for (const use of clone.querySelectorAll("use")) {
      const ref = (use.getAttribute("href") || use.getAttribute("xlink:href") || "").slice(1);
      if (ref && !clone.querySelector("#" + CSS.escape(ref))) {
        const target = document.getElementById(ref);
        if (target) {
          let defs = clone.querySelector("defs");
          if (!defs) { defs = document.createElementNS("http://www.w3.org/2000/svg", "defs"); clone.prepend(defs); }
          defs.appendChild(target.cloneNode(true));
        }
      }
    }
    // computed presentation properties become attributes on drawn shapes (defaults left out);
    // hidden parts are dropped
    const SHAPES = new Set(["path", "circle", "rect", "ellipse", "line", "polyline", "polygon", "text", "use"]);
    const DEFAULTS = { "fill-opacity": "1", "fill-rule": "nonzero", stroke: "none", "stroke-width": "1",
      "stroke-opacity": "1", "stroke-linecap": "butt", "stroke-linejoin": "miter", "stroke-miterlimit": "4",
      "stroke-dasharray": "none", "stroke-dashoffset": "0", opacity: "1", "clip-rule": "nonzero" };
    const orig = [svg, ...svg.querySelectorAll("*")];
    const copy = [clone, ...clone.querySelectorAll("*")];
    const counts = new Map();
    const drop = [];
    orig.forEach((o, i) => {
      const c = copy[i];
      if (!c) return;
      const cs = getComputedStyle(o);
      if (cs.display === "none" || cs.visibility === "hidden") { drop.push(c); return; }
      const tag = o.tagName.toLowerCase();
      const inDefs = !!o.closest("defs, clipPath, mask, pattern, symbol, marker");
      if (SHAPES.has(tag) || tag === "g") {
        for (const p of PROPS) {
          let v = cs.getPropertyValue(p);
          if (!v) continue;
          if (p === "stroke-width" || p === "stroke-dashoffset" || p === "stroke-miterlimit") v = String(parseFloat(v));
          if (DEFAULTS[p] === v || (p === "fill" && v === "rgb(0, 0, 0)" && tag === "g")) { c.removeAttribute(p); continue; }
          if (tag === "g" && p !== "opacity") continue; // shapes carry their own computed values
          c.setAttribute(p, v);
          if (!inDefs && SHAPES.has(tag) && (p === "fill" || p === "stroke") && isColor(v))
            counts.set(v, (counts.get(v) || 0) + 1);
        }
        if (cs.transform && cs.transform !== "none" && !o.hasAttribute("transform")) c.setAttribute("transform", cs.transform);
      }
      c.removeAttribute("class");
      c.removeAttribute("style");
    });
    drop.forEach((n) => n !== clone && n.remove());
    // the main color becomes currentColor
    const main = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (main) for (const n of [clone, ...clone.querySelectorAll("*")])
      for (const p of ["fill", "stroke"]) if (n.getAttribute(p) === main) n.setAttribute(p, "currentColor");
    // unique ids, references updated
    let k = 0;
    const map = new Map();
    for (const n of clone.querySelectorAll("[id]")) { const id = "mark-" + ++k; map.set(n.id, id); n.id = id; }
    for (const n of [clone, ...clone.querySelectorAll("*")]) {
      for (const a of [...n.attributes]) {
        let v = a.value;
        for (const [from, to] of map) v = v.split(`url(#${from})`).join(`url(#${to})`).replace(new RegExp(`^#${from}$`), `#${to}`);
        if (v !== a.value) n.setAttribute(a.name, v);
      }
    }
    // a clean root. The full form's viewBox is trimmed to what it draws (plus half the widest
    // stroke), so it lines up with text by its real edges; the small form keeps its own grid,
    // because a pixel-snapped design only stays snapped on the grid it was drawn on.
    let vb = svg.getAttribute("viewBox") || `0 0 ${svg.getBoundingClientRect().width} ${svg.getBoundingClientRect().height}`;
    if (trim) {
      const b = svg.getBBox();
      const half = Math.max(0, ...[...svg.querySelectorAll("*")].filter((n) => getComputedStyle(n).stroke !== "none")
        .map((n) => parseFloat(getComputedStyle(n).strokeWidth) || 0)) / 2;
      const r = (v) => Math.round(v * 100) / 100;
      if (b.width > 0 && b.height > 0) vb = [b.x - half, b.y - half, b.width + 2 * half, b.height + 2 * half].map(r).join(" ");
    }
    for (const a of [...clone.attributes]) clone.removeAttribute(a.name);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("viewBox", vb);
    clone.removeAttribute("fill"); clone.removeAttribute("stroke");
    return { svg: clone.outerHTML, mainColor: main || null };
  }
  return { full: exportOne(at(128), true), small: exportOne(at(16), false) };
});
await browser.close();

if (!result.full && !result.small) {
  console.error("no 128px or 16px <svg> found: is the size ladder rendered (contract §1, section 2)?");
  process.exit(1);
}
for (const [key, name] of [["full", "mark.svg"], ["small", "mark-small.svg"]]) {
  if (!result[key]) { console.warn(`no ${key === "full" ? "128" : "16"}px instance: ${name} not written`); continue; }
  writeFileSync(join(outDir, name), result[key].svg + "\n");
  console.log(`wrote ${join(outDir, name)} (main color ${result[key].mainColor} became currentColor)`);
}
if (errors.length) console.warn("page errors:", errors.slice(0, 3));
