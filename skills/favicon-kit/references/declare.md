# Declaring the icons, per framework

The shape is the same everywhere: the framework declares the **Apple icon only**; the tab icon
is one `<link rel="icon">` created by an inline script during parse and updated in place by the
site's theme code. Nothing else may emit an icon link, or the browser picks between candidates
and the pick is undefined (Chromium: the PNG over the SVG; between two PNGs, unknown).

## Next.js App Router (React 19, next-themes)

1. Delete `app/icon.*` and `app/apple-icon.*` (the filename conventions auto-emit links). Put the
   PNGs in `public/` (`icon-light.png`, `icon-dark.png`, `apple-icon.png`).
2. In the root `layout.tsx`:

```ts
export const metadata: Metadata = {
  // ...
  icons: { apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" } },
};
```

3. Copy `references/theme-favicon.tsx` to `components/theme-favicon.tsx` and mount it inside the
   theme provider (it needs `useTheme`), anywhere in the tree; the `<script>` it renders is
   hydrated, not re-executed, and React never touches the link the script created:

```tsx
<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
  <ThemeFavicon />
  {children}
</ThemeProvider>
```

4. CSP: `script-src` must allow inline scripts (`'unsafe-inline'` or a nonce). A site running
   next-themes already does, because next-themes injects its own inline script.

Server HTML will show the `apple-touch-icon` link, the creator script, and NO `rel="icon"` link;
after load there is exactly one, created client-side. That is the correct state.

## Plain HTML, Astro, Vite, Eleventy (no React)

The paths below are root-absolute. Under a sub-path (a GitHub Pages project site such as
`user.github.io/repo/`), make them relative to the page or prefix the base path.

In `<head>`, before any stylesheet so the icon is decided early:

```html
<link rel="apple-touch-icon" href="/apple-icon.png" sizes="180x180" type="image/png">
<script>
  (function () {
    try {
      var t = localStorage.getItem("theme"); // whatever key the site's theme toggle writes
      var d = t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
      var l = document.createElement("link");
      l.id = "theme-favicon"; l.rel = "icon"; l.type = "image/png"; l.setAttribute("sizes", "32x32");
      l.href = "/icon-" + (d ? "dark" : "light") + ".png";
      document.head.appendChild(l);
    } catch (e) {}
  })();
</script>
```

And wherever the site's toggle sets the theme, update the same element:

```js
document.getElementById("theme-favicon").href = "/icon-" + mode + ".png"; // mode: "light" | "dark"
```

If the site has no toggle at all (OS-only theming), the inline script alone is enough; do not
fall back to two `<link media="(prefers-color-scheme: …)">` entries "for simplicity": Chromium
honors `media` on icon links, but the moment a toggle is added the media pair fights it.

## Sites with no JavaScript at all

Ship the light-mode PNG as the single `<link rel="icon">`. The light-ground brand color reads
on a dark tab strip too (dimmer), the reverse is not true (a lime that glows on dark measured
1.54:1 on white).
