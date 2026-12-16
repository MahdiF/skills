// shoot.mjs: a full-page PNG per variant, for the screenshot pass ("does it look designed?").
// Usage: OUT=/abs/shots node shoot.mjs lab/variants/*.html
// Stills only; motion is anim-check.mjs's job. Variants paint one frame at init even when hidden,
// so a still is reliable.
import { basename } from "node:path";
import { mkdirSync } from "node:fs";
import { launch, fileUrl } from "./browser.mjs";

const OUT = process.env.OUT;
if (!OUT) { console.error("set OUT=/abs/output-dir"); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const browser = await launch();
for (const f of process.argv.slice(2)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(fileUrl(f), { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const out = `${OUT}/${basename(f, ".html")}.png`;
  await page.screenshot({ path: out, fullPage: true });
  console.log("ok:", out);
  await page.close();
}
await browser.close();
