// anim-check.mjs: verify a logo-lab variant's motion in a real browser, over real time.
// Screenshot-diffing with Chrome's --screenshot CLI mode can't judge motion: that mode fires zero
// requestAnimationFrame callbacks, so it "proves" a working animation broken. This drives the page
// through Playwright and samples the SVG state over wall-clock time.
//
// Checks per file: no horizontal scroll · animates (more than 1 distinct SVG state over ~11s; the
// cycle idles ~4s, so sample long) · reduced motion collapses to exactly 1 state · no console errors.
// Usage: node anim-check.mjs lab/variants/*.html
import { basename } from "node:path";
import { launch, fileUrl } from "./browser.mjs";

const SAMPLE_MS = 250, WINDOW_MS = 11000;
const browser = await launch();
for (const f of process.argv.slice(2)) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(fileUrl(f), { waitUntil: "load" });
  await page.waitForTimeout(400);

  const res = await page.evaluate(async ({ SAMPLE_MS, WINDOW_MS }) => {
    const snap = () => Array.from(document.querySelectorAll("svg")).slice(0, 3)
      .map(s => s.innerHTML.replace(/\s+/g, "")).join("|");
    const states = new Set();
    const t0 = performance.now();
    while (performance.now() - t0 < WINDOW_MS) {
      states.add(snap());
      await new Promise(r => setTimeout(r, SAMPLE_MS));
    }
    return {
      distinctStates: states.size,
      scrollOK: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    };
  }, { SAMPLE_MS, WINDOW_MS });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(300);
  const rm = await page.evaluate(async () => {
    const snap = () => Array.from(document.querySelectorAll("svg")).slice(0, 3)
      .map(s => s.innerHTML.replace(/\s+/g, "")).join("|");
    const s = new Set();
    for (let i = 0; i < 16; i++) { s.add(snap()); await new Promise(r => setTimeout(r, 250)); }
    return s.size;
  });

  console.log(JSON.stringify({
    file: basename(f), ...res,
    animates: res.distinctStates > 1,
    reducedMotionStatic: rm === 1,
    consoleErrors: errors.slice(0, 3),
  }));
  await page.close();
}
await browser.close();
