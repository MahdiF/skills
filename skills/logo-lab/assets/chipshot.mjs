// chipshot.mjs: screenshot each variant's REAL 16px favicon chips at deviceScaleFactor 1, so the
// PNGs are exactly the pixels a browser paints, then magnify them (image-rendering: pixelated) into
// one contact sheet: that sheet is the decision artifact for a logo lab.
//
// WHY pixels and not the DOM: several marks draw the ring as a <path>, so the only <circle> is
// the clipPath shape and a stroke-width probe silently reads the wrong element; getComputedStyle
// also returns the initial "1" when nothing set it. Only painted pixels tell the truth.
//
// Usage: OUT=/abs/chips node chipshot.mjs lab/variants/*.html
// Writes <name>-light.png and <name>-dark.png per variant, and contact-sheet.png.
import { basename } from "node:path";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { launch, fileUrl } from "./browser.mjs";

const OUT = process.env.OUT;
if (!OUT) { console.error("set OUT=/abs/output-dir"); process.exit(1); }
mkdirSync(OUT, { recursive: true });

const browser = await launch();
for (const f of process.argv.slice(2)) {
  const name = basename(f, ".html");
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(fileUrl(f), { waitUntil: "load" });
  await page.waitForTimeout(500);

  // tag the 16px chips that live in a tab-strip/favicon context (light + dark)
  const found = await page.evaluate(() => {
    const hits = [];
    for (const svg of document.querySelectorAll("svg")) {
      const b = svg.getBoundingClientRect();
      if (Math.round(b.width) !== 16) continue;
      let ctx = "";
      for (let n = svg.parentElement, i = 0; n && i < 6; n = n.parentElement, i++) {
        const t = (n.className && String(n.className)) || "";
        if (/tab|chip|fav|strip|browser/i.test(t)) { ctx = t; break; }
      }
      if (!ctx) continue;
      // the nearest ancestor that says light or dark decides (the strip, not only the chip)
      let dark = false;
      for (let n = svg.parentElement; n && n !== document.body; n = n.parentElement) {
        const t = String(n.className || "");
        if (/dk|dark/i.test(t)) { dark = true; break; }
        if (/\blt\b|(?<!high)light/i.test(t)) break;
      }
      const id = "shot-" + (dark ? "dark" : "light");
      if (!document.getElementById(id)) { svg.id = id; hits.push(id); }
    }
    return hits;
  });

  for (const id of found) {
    try { await page.locator("#" + id).screenshot({ path: `${OUT}/${name}-${id.replace("shot-", "")}.png` }); }
    catch (e) { console.log("  skip", name, id, e.message.slice(0, 60)); }
  }
  console.log(name, "->", found.join(", ") || "no tagged 16px chip found");
  await page.close();
}
// The contact sheet: every variant's light and dark chip, magnified 12x, labeled.
const rows = process.argv.slice(2).map((f) => {
  const name = basename(f, ".html");
  const img = (k) => {
    const p = `${OUT}/${name}-${k}.png`;
    return existsSync(p) ? `<img src="data:image/png;base64,${readFileSync(p).toString("base64")}">` : "<i>none</i>";
  };
  return `<div class="row"><b>${name}</b><span class="lt">${img("light")}</span><span class="dk">${img("dark")}</span></div>`;
}).join("");
const sheet = await browser.newPage({ viewport: { width: 760, height: 400 }, deviceScaleFactor: 1 });
await sheet.setContent(`<style>body{margin:0;padding:24px;font:13px system-ui;background:#eee;width:712px}
.row{display:flex;align-items:center;gap:24px;margin-bottom:16px}.row b{width:220px}
span{padding:12px;border-radius:10px}.lt{background:#f3f3f3}.dk{background:#202124}
img{width:192px;height:192px;image-rendering:pixelated;display:block}</style>${rows}`);
await sheet.screenshot({ path: `${OUT}/contact-sheet.png`, fullPage: true });
console.log("contact sheet ->", `${OUT}/contact-sheet.png`);
await browser.close();
