"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";

// The favicon follows the SITE's theme, not just the OS. A favicon is a separate document: neither
// `html.dark` nor a `prefers-color-scheme` query inside an SVG can see the site's theme toggle, so a
// visitor on a light OS who switches the site to dark would keep the light-mode mark.
//
// The ONE `rel="icon"` link is created by the inline script below, the way next-themes sets the
// `html` class: it runs during parse, before the first paint, and reads the same `theme` key and
// system query next-themes will resolve to. The effect then only changes that element's `href` on
// toggle, which Chromium refetches (verified 2026-09-15). The link is deliberately NOT rendered by
// React and the framework metadata must not declare one: React 19 hoists `<link>`s and reconciles
// them by href, so rendering, swapping, or hand-mutating the favicon through React left two icon
// links behind (the hydrated one plus a re-created one), and the browser's pick between them is
// undefined. Requires a CSP that allows inline scripts, which next-themes already needs.
//
// Adapt: the storage key (`theme` is next-themes' default), the file names, the sizes attribute.
const ID = "theme-favicon";
const CREATE = `(function(){try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var l=document.createElement("link");l.id="${ID}";l.rel="icon";l.type="image/png";l.setAttribute("sizes","32x32");l.href="/icon-"+(d?"dark":"light")+".png";document.head.appendChild(l)}catch(e){}})()`;

export function ThemeFavicon() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const link = document.getElementById(ID);
    if (!(link instanceof HTMLLinkElement)) return;
    if (resolvedTheme === "light" || resolvedTheme === "dark") {
      link.href = `/icon-${resolvedTheme}.png`;
    }
  }, [resolvedTheme]);
  return <script dangerouslySetInnerHTML={{ __html: CREATE }} />;
}
