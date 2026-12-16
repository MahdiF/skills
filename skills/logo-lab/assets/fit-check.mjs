// fit-check.mjs: how closely a vector rebuild matches the option it was rebuilt from.
//
//   node fit-check.mjs <review-dir> <id> <candidate.svg> [--out overlay.png] [--save-cutout cut.png]
//
// Opens the review page in <review-dir> headless (its files are served to the page directly, no
// server and no port), cuts option <id> the way the page does, renders the candidate SVG the same
// way (trimmed to what it paints, long side filling a 512px square), and compares the two
// silhouettes. Prints the overlap (intersection over union) and writes an overlay: gray where
// both paint, red where only the generated option paints (the rebuild is missing it), blue where
// only the rebuild paints (it added something). 96% and up is a faithful rebuild; 92 to 96 is
// close, look at the overlay; under 92 the shape has drifted (or was corrected on purpose: say so).
// --save-cutout writes the cut option as a transparent PNG (to send to a vectorizing model).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { launch } from "./browser.mjs";

const args = process.argv.slice(2);
const [dir, id, svgFile] = args;
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
if (!dir || !id || (!svgFile && !opt("--save-cutout")) || (svgFile && svgFile.startsWith("--") && !opt("--save-cutout"))) {
  console.error("usage: node fit-check.mjs <review-dir> <id> <candidate.svg> [--out overlay.png] [--save-cutout cut.png]"); process.exit(1);
}
const root = resolve(dir);
const TYPES = { ".html": "text/html", ".json": "application/json", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".js": "text/javascript", ".css": "text/css" };

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 1 });
await page.route("http://review.local/**", (route) => {
  const p = join(root, decodeURIComponent(new URL(route.request().url()).pathname));
  if (!p.startsWith(root) || !existsSync(p)) return route.fulfill({ status: 404, body: "not found" });
  route.fulfill({ status: 200, body: readFileSync(p), contentType: TYPES[extname(p).toLowerCase()] || "application/octet-stream" });
});
await page.goto("http://review.local/index.html");
await page.waitForSelector("html[data-ready]", { timeout: 60000 });
if (!(await page.evaluate((n) => window.logoLab.ids().includes(Number(n)), id))) {
  console.error(`option ${id} is not on the review page (it has ${await page.evaluate(() => window.logoLab.ids().join(", "))})`);
  await browser.close(); process.exit(1);
}

if (opt("--save-cutout")) {
  const url = await page.evaluate((n) => window.logoLab.cutout(n, 1024), id);
  writeFileSync(opt("--save-cutout"), Buffer.from(url.split(",")[1], "base64"));
  console.log(`wrote ${opt("--save-cutout")} (option ${id}, 1024px, transparent)`);
}

if (svgFile && !svgFile.startsWith("--")) {
  const svg = readFileSync(svgFile, "utf8");
  const r = await page.evaluate(async ({ n, svg }) => {
    const S = 512;
    const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const target = await load(window.logoLab.mask(n, S));
    // the candidate: rendered big, trimmed to its painted pixels, then fitted like the cutout
    const big = document.createElement("canvas"); big.width = big.height = 1024;
    const bx = big.getContext("2d");
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
    const vb = (doc.getAttribute("viewBox") || "0 0 100 100").split(/[\s,]+/).map(Number);
    const k = 1024 / Math.max(vb[2], vb[3]);
    doc.setAttribute("width", vb[2] * k); doc.setAttribute("height", vb[3] * k);
    const img = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(doc)));
    bx.drawImage(img, 0, 0);
    const bd = bx.getImageData(0, 0, 1024, 1024).data;
    let x0 = 1024, y0 = 1024, x1 = -1, y1 = -1;
    for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (bd[(y * 1024 + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { error: "the candidate SVG paints nothing" };
    const w = x1 - x0 + 1, h = y1 - y0 + 1, sc = S / Math.max(w, h);
    const cand = document.createElement("canvas"); cand.width = cand.height = S;
    const cx = cand.getContext("2d"); cx.imageSmoothingQuality = "high";
    cx.drawImage(big, x0, y0, w, h, (S - w * sc) / 2, (S - h * sc) / 2, w * sc, h * sc);
    const tc = document.createElement("canvas"); tc.width = tc.height = S; tc.getContext("2d").drawImage(target, 0, 0);
    const A = tc.getContext("2d").getImageData(0, 0, S, S).data, B = cx.getImageData(0, 0, S, S).data;
    const ov = document.createElement("canvas"); ov.width = ov.height = S;
    const ox = ov.getContext("2d"); const od = ox.createImageData(S, S);
    let both = 0, any = 0, onlyA = 0, onlyB = 0;
    for (let i = 0; i < S * S; i++) {
      const a = A[i * 4 + 3] > 127, b = B[i * 4 + 3] > 127, o = i * 4;
      if (a || b) any++;
      if (a && b) { both++; od.data.set([150, 150, 150, 255], o); }
      else if (a) { onlyA++; od.data.set([230, 60, 50, 255], o); }
      else if (b) { onlyB++; od.data.set([40, 110, 230, 255], o); }
      else od.data.set([255, 255, 255, 255], o);
    }
    ox.putImageData(od, 0, 0);
    return { iou: both / any, missing: onlyA / any, extra: onlyB / any, overlay: ov.toDataURL("image/png") };
  }, { n: Number(id), svg });
  if (r.error) { console.error(r.error); await browser.close(); process.exit(1); }
  const verdict = r.iou >= 0.96 ? "a faithful rebuild" : r.iou >= 0.92 ? "close: check the overlay" : "drifted: compare the overlay and refit";
  console.log(`option ${id} vs ${svgFile}: overlap ${(r.iou * 100).toFixed(1)}% (${verdict}); missing ${(r.missing * 100).toFixed(1)}%, extra ${(r.extra * 100).toFixed(1)}%`);
  const out = opt("--out");
  if (out) { writeFileSync(out, Buffer.from(r.overlay.split(",")[1], "base64")); console.log(`overlay: ${out} (gray both, red only the option, blue only the rebuild)`); }
}
await browser.close();
