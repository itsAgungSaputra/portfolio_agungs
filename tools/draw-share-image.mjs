// Usage: node tools/draw-share-image.mjs   (needs the dev server on port 5199)
// Draws public/share.jpg, the picture chat apps and LinkedIn show next to a link to this site.
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import sharp from "sharp";

const SIZE = { width: 1200, height: 630 };
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });

const room = await browser.newPage({ viewport: SIZE });
await room.addInitScript(() => localStorage.setItem("theme", "light"));
await room.goto("http://localhost:5199/#room/bed");
await room.waitForSelector("canvas", { timeout: 45000 });
await room.waitForFunction(() => !document.querySelector(".room-loading"), null, { timeout: 45000 });
await room.addStyleTag({ content: ".hud, .hotspot { display: none !important; }" });
await room.waitForTimeout(2500);
const picture = (await room.screenshot({ type: "jpeg", quality: 95 })).toString("base64");

const font = (await readFile("node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2")).toString("base64");
const card = await browser.newPage({ viewport: SIZE });
await card.setContent(`<style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${font}); font-weight: 400 900; }
* { margin: 0; }
body { width: 1200px; height: 630px; position: relative; overflow: hidden; font-family: S; color: #FAFAF9; background: #111110 url(data:image/jpeg;base64,${picture}) center / cover; }
div { position: absolute; inset: auto 0 0; padding: 26px 48px 34px; background: #111110; display: flex; align-items: baseline; justify-content: space-between; }
h1 { font-size: 76px; font-weight: 800; letter-spacing: -.045em; line-height: 1; }
p { font-size: 30px; font-weight: 550; color: #F59E0B; }
</style><div><h1>Agung Saputra</h1><p>Front-End Developer, Gorontalo</p></div>`);
await card.evaluate(() => document.fonts.ready);
await sharp(await card.screenshot()).jpeg({ quality: 84 }).toFile("public/share.jpg");
await browser.close();
