# AGENTS.md: working in this repo

This repo holds three agent skills (`skills/`) and a short `README.md`. Their pages, with examples and
a live demo, are at https://cloco.bz/skills/ (another repo). Read this before changing anything.

## Layout

- `skills/<name>/SKILL.md` and its `references/`, `assets/`, `scripts/`: what an agent loads. A
  skill must work on its own, installed alone, on any machine.
- `skills/design-lab/assets/shell.html` and `serve.mjs` are **the master copy of the viewer**.
  logo-lab ships byte-identical copies. After editing either, run `npm run fix` (it copies them).
- `.github/skills.webp`: the README image. It shows every skill, with equal space.
- `.claude-plugin/`: the Claude Code plugin manifests. The `npx skills` CLI finds `skills/` on its
  own.

## Rules

1. **Run the check before every commit**: `npm run check` (zero dependencies). Enable the hook
   once per clone so it runs by itself: `git config core.hooksPath .githooks`.
2. **Skill text is generic.** No personal names, private project names, machine paths, IP
   addresses or emails; lessons stay, their private provenance goes ("measured on a production
   site"). The check enforces a list.
3. **Copy is American English, and the prose has no em or en dashes** (use a period, comma, colon
   or "to").
4. **Never hardcode where a skill is installed.** Say "this skill's own `scripts/` folder";
   plugin installs and `npx skills` installs land in different places.
5. **Scripts find their tools politely**: Chrome via `CHROME=` or the usual install paths;
   Playwright from the current project or a scratch prefix, never installed into the user's
   project.
6. A change to what a skill does also updates its line in `README.md` and its page on cloco.bz.
