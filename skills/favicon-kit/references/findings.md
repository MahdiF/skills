# The evidence behind the rules

All measured on a production Next.js site (React 19, next-themes), 2026-09-15 and 16, while its
favicon was fixed and shipped.

**Chromium takes the PNG over the SVG, in either order.** Test pages declared
`<link rel="icon" href="/mark.svg?x" sizes="any" type="image/svg+xml">` and
`<link rel="icon" href="/light.png?x" sizes="32x32" type="image/png">`, SVG first and PNG first.
The `http.server` access log showed `light.png` fetched both times and `mark.svg` never. The
browser tooling's network log recorded nothing for either, which is why the server log is the
instrument. Consequence: on the live site, Chrome users had been seeing the plated
`icon.png` the whole time the "transparent, adaptive" `icon.svg` was in the head.

**`media` on `<link rel="icon">` works in Chromium.** Light emulation fetched `light.png`, dark
fetched `dark.png`. It is still OS-only: no attribute on a link can see a site's own toggle.

**Setting `link.href` at runtime triggers an immediate refetch in Chromium.** The swap test page
fetched `swapped.png?s=<timestamp>` the moment the href changed.

**React 19 hoisted `<link>`s leave duplicates.** Three designs, each verified in a real browser:
(a) an effect mutating Next's metadata links: React re-created the `icon-dark` link with its
`media` intact beside the swapped ones; (b) a component rendering a `media` pair on the server
and a single link after resolve: both existing links' hrefs became `icon-dark.png`, the `media`
attributes stayed, nothing unmounted; (c) a single React `<link>` whose `href` changes: the
hydrated `icon-light.png` link stayed and a new `icon-dark.png` link was added. The inline
creator script plus an effect that only sets `href` produced exactly one link across load,
two toggles and a second route.

**"Has an alpha channel" is not "transparent".** `ffprobe` reported `pix_fmt=rgba` and `sips`
reported `hasAlpha: yes` for both plated PNGs; a raw `-pix_fmt rgba` dump showed 1024/1024 and
32400/32400 pixels at `a=255`. The 32px one was a dark rounded square with opaque white corners
and the mark inset 3px; the Apple one a full dark square with the mark inset 34px (19%).

**Headless Chrome rasterizes a bare SVG file offset.** Opening `icon.svg` directly gave a glyph
bbox starting at x=90 in a 320px frame: the default 8px body margin plus viewport fitting. The
zero-margin wrapper page gave `x0-319 y0-319`. The same wrapper, at 32px, reproduced the shipped
`icon-light.png` and `icon-dark.png` byte for byte.

**Stroke weight survives full bleed.** The ring carried ~3px of painted coverage at 16px against
the 1.25px floor in logo-lab's favicon stroke spec; removing the 3px inset made it larger, not smaller.

**The Apple inset.** 19% (the mark at 62%) had been hand-picked at the landing rebuild; iOS only
masks the corners (radius ≈ 22% of the side), so nothing forced it. Candidates 19/12/10/6% were
sheeted through that mask; 10% won (the mark at 80%, Apple's icon-grid ratio for a primary
circle) and became the rule. 6% read cropped.
