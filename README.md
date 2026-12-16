# Design skills for agents

Skills that make real options, then judge them. The ones I use in Claude Code, free and open source.

<a href="https://cloco.bz/skills/"><img src=".github/skills.webp" width="100%" alt="The three skills. Logo Lab: six logo options with one picked. Favicon Kit: the logo in a light and a dark browser tab, and as a home screen icon. Design Lab: six landing page directions with one picked." /></a>

**[See how each one works, with examples: cloco.bz/skills](https://cloco.bz/skills/)**

## Install

```bash
npx skills add MahdiF/skills
```

Just one: `npx skills add MahdiF/skills --skill logo-lab`

Or as a Claude Code plugin:

```
/plugin marketplace add MahdiF/skills
/plugin install mahdi@mahdif
```

## Try it

Open your project in Claude Code and ask in plain words:

- "Design a logo for this project."
- "Make the favicons from logo.svg."
- "Show me six directions for our landing page."

## The skills

- **[Logo Lab](https://cloco.bz/skills/logo-lab/)** makes logo options with an image model or in SVG, and judges
  them at 16 pixels in a browser tab.
- **[Favicon Kit](https://cloco.bz/skills/favicon-kit/)** turns a logo into the browser tab and home screen icons,
  tested in a real browser.
- **[Design Lab](https://cloco.bz/skills/design-lab/)** builds up to six design directions in parallel, in one
  viewer you flip through.

For a new brand, run Logo Lab, then Favicon Kit. See Logo Lab's image method on a real brand, start to finish:
[How to design a logo with AI in under an hour](https://youtu.be/i8EKGw8x5sc).

## What they need

- Node 18 or later, and Chrome or Chromium. They render the icons and take the screenshots.
- Python 3 for Favicon Kit.
- `playwright-core` for Logo Lab's checks. The skill installs it once, outside your project.
- A paid [fal.ai](https://fal.ai) key in `FAL_KEY`, only for Logo Lab's image method. The skill tells the agent to ask
  before spending.
- An agent that can run others in parallel, like Claude Code, to build directions at the same time. Elsewhere they are
  built one after another.

## Credits

Design Lab builds on the idea of Emil Kowalski's
[`prototype`](https://github.com/emilkowalski/skills) skill. Not affiliated with or endorsed by Emil.
MIT license.
