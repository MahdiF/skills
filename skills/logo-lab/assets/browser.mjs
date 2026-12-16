// browser.mjs: find Playwright and a browser to drive it, without touching the user's project.
//
// playwright-core resolves from the current project if it has it, otherwise from a scratch prefix
// outside any project: npm i --prefix "${TMPDIR:-/tmp}/logo-lab-pw" playwright-core  (PW_PREFIX overrides).
// The browser: CHROME=/path if set; otherwise Playwright's own Chromium if it is installed;
// otherwise the Chrome or Chromium already on the machine. Always headless.
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

export const PW_PREFIX = process.env.PW_PREFIX || join(process.env.TMPDIR || tmpdir(), "logo-lab-pw");

function loadPlaywright() {
  for (const base of [join(process.cwd(), "/"), join(PW_PREFIX, "/")]) {
    const req = createRequire(base);
    for (const name of ["playwright-core", "playwright"]) {
      try { return req(name); } catch {}
    }
  }
  console.error(`playwright-core not found. Install it once, outside your project:\n  npm i --prefix "${PW_PREFIX}" playwright-core`);
  process.exit(1);
}

const SYSTEM_CHROME = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

export async function launch() {
  const { chromium } = loadPlaywright();
  if (process.env.CHROME) return chromium.launch({ executablePath: process.env.CHROME });
  try { return await chromium.launch(); } catch {}
  const executablePath = SYSTEM_CHROME.find((p) => existsSync(p));
  if (!executablePath) {
    console.error("no browser found: set CHROME=/path/to/chrome, or run `npx playwright-core install chromium`");
    process.exit(1);
  }
  return chromium.launch({ executablePath });
}

export const fileUrl = (f) => (f.startsWith("http") ? f : "file://" + (f.startsWith("/") ? f : join(process.cwd(), f)));
