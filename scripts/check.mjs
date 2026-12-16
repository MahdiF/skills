// check.mjs: the repo's verify. Zero dependencies. Runs as the pre-commit hook.
//
//   node scripts/check.mjs         report, exit 1 on any problem
//   node scripts/check.mjs --fix   also copy the viewer engine from design-lab into logo-lab
//
// Checks: each skill's frontmatter; logo-lab's copy of the engine matches design-lab's; every
// relative link and image in the markdown resolves; no personal or private-project detail in any
// tracked file; no em or en dashes in the prose; the plugin manifests parse.
import { readFileSync, existsSync, readdirSync, copyFileSync, statSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join, extname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fix = process.argv.includes("--fix");
const problems = [];
const bad = (file, msg) => problems.push(`${file}: ${msg}`);

// 1. Frontmatter: name matches the folder, a description that fits the skill list.
const skillsDir = join(root, "skills");
const skills = readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory());
for (const s of skills) {
  const f = join(skillsDir, s, "SKILL.md");
  if (!existsSync(f)) { bad(`skills/${s}`, "no SKILL.md"); continue; }
  const fm = readFileSync(f, "utf8").match(/^---\n([\s\S]*?)\n---/);
  if (!fm) { bad(`skills/${s}/SKILL.md`, "no frontmatter"); continue; }
  const name = fm[1].match(/^name:\s*(.+)$/m)?.[1].trim();
  const desc = fm[1].match(/^description:\s*"?(.+?)"?$/m)?.[1];
  if (name !== s) bad(`skills/${s}/SKILL.md`, `name "${name}" does not match its folder`);
  if (!desc) bad(`skills/${s}/SKILL.md`, "no description");
  else if (desc.length > 1024) bad(`skills/${s}/SKILL.md`, `description is ${desc.length} chars (max 1024)`);
}

// 2. The engine: design-lab holds the master viewer and server; logo-lab ships identical copies.
for (const f of ["shell.html", "serve.mjs"]) {
  const master = join(skillsDir, "design-lab/assets", f);
  const copy = join(skillsDir, "logo-lab/assets", f);
  const same = existsSync(copy) && readFileSync(master).equals(readFileSync(copy));
  if (!same && fix) { copyFileSync(master, copy); console.log(`fixed: copied design-lab/assets/${f} into logo-lab`); }
  else if (!same) bad(`skills/logo-lab/assets/${f}`, "differs from design-lab's master (run: node scripts/check.mjs --fix)");
}

// The files git would commit.
const files = execSync("git ls-files -co --exclude-standard", { cwd: root, encoding: "utf8" })
  .split("\n").filter(Boolean).filter((f) => existsSync(join(root, f)));
const TEXT = new Set([".md", ".html", ".mjs", ".js", ".py", ".sh", ".json", ".tsx", ".ts", ".txt", ".yml", ".yaml", ".css", ".svg", ""]);
const text = files.filter((f) => TEXT.has(extname(f)) && !f.endsWith("package-lock.json"));
const read = (f) => readFileSync(join(root, f), "utf8");

// 3. Relative links and images in markdown resolve.
for (const f of text.filter((f) => f.endsWith(".md"))) {
  const body = read(f).replace(/```[\s\S]*?```/g, "");
  const targets = [...body.matchAll(/\]\(([^)\s]+)\)/g), ...body.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  for (const t of targets) {
    if (/^(https?:|mailto:|#)/.test(t)) continue;
    const path = decodeURIComponent(t.split("#")[0].split("?")[0]);
    if (path && !existsSync(join(root, dirname(f), path))) bad(f, `broken link: ${t}`);
  }
}

// 4. Nothing personal or private: machine paths and private addresses, plus the maintainer's own list
// when it is there (notes/ is not in git). Skill text also gets that list's stricter half.
const PRIVATE = join(root, "notes/private-words.json");
const mine = existsSync(PRIVATE) ? JSON.parse(readFileSync(PRIVATE, "utf8")) : { everywhere: [], skills: [] };
const res = (list) => list.map((w) => new RegExp(w, "i"));
const CORE = [/\/users\/[a-z]/i, /\/home\/[a-z]/i, /\b100\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, ...res(mine.everywhere)];
const SKILL_ONLY = res(mine.skills);
for (const f of text) {
  const body = read(f);
  for (const re of f.startsWith("skills/") ? [...CORE, ...SKILL_ONLY] : CORE) {
    const m = body.match(re);
    if (m) bad(`${f}:${body.slice(0, m.index).split("\n").length}`, `private detail matched ${re}: "${m[0]}"`);
  }
}

// 5. No em or en dashes in the prose people read (agent reports are kept verbatim).
const PROSE = (f) => f.endsWith(".md") && !/\/reports\//.test(f) || f === "NOTICE";
for (const f of files.filter(PROSE)) {
  read(f).split("\n").forEach((l, i) => { if (/[–—]/.test(l)) bad(`${f}:${i + 1}`, "em or en dash (use a period, comma, colon or \"to\")"); });
}

// 6. Manifests parse.
for (const f of files.filter((f) => f.endsWith(".json"))) {
  try { JSON.parse(read(f)); } catch (e) { bad(f, `invalid JSON: ${e.message}`); }
}

if (problems.length) {
  console.error(`check: ${problems.length} problem(s)\n  ` + problems.join("\n  "));
  process.exit(1);
}
console.log(`check: ok (${skills.length} skills, ${text.length} text files)`);
