// Gathers what the iPhone app ships into www/, which Capacitor copies into the Xcode project.
// The app is the same page as the web demo, bundled on the phone: it opens offline, with no
// download wait, and App Review sees an app rather than a website.
// Run with `npm run build` (or `npm run ios`, which also syncs and opens Xcode).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), SRC = join(ROOT, "docs"), OUT = join(ROOT, "www");
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT);
cpSync(SRC, OUT, { recursive: true });
// Capacitor's runtime goes in ahead of the game, so the haptics and status-bar plugins are there when it asks.
cpSync(join(ROOT, "node_modules/@capacitor/core/dist/capacitor.js"), join(OUT, "capacitor.js"));
const page = join(OUT, "index.html"), html = readFileSync(page, "utf8");
const at = '<script src="engine.js"></script>';
if (!html.includes(at)) throw new Error("index.html: couldn't find where to load Capacitor");
// The fonts ship inside the app too, so it looks right with no signal.
mkdirSync(join(OUT, "fonts"));
const F = [["Anton", 400, "@fontsource/anton/files/anton-latin-400-normal.woff2"],
  ...[500, 600, 700].map(w => ["Barlow Condensed", w, `@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`]),
  ...[[400, "normal"], [400, "italic"], [700, "normal"]].map(([w, s]) => ["Libre Baskerville", w, `@fontsource/libre-baskerville/files/libre-baskerville-latin-${w}-${s}.woff2`, s])];
let css = "";
for (const [fam, w, p, st = "normal"] of F) { const n = p.split("/").pop(); cpSync(join(ROOT, "node_modules", p), join(OUT, "fonts", n));
  css += `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};font-display:block;src:url(fonts/${n}) format('woff2')}\n`; }
const gf = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/;
if (!gf.test(html)) throw new Error("index.html: couldn't find the Google Fonts link");
writeFileSync(page, html.replace(gf, `<style>${css}</style>`).replace(at, '<script src="capacitor.js"></script>' + at));
console.log("www/ ready");
