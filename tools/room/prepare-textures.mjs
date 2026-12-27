// Usage: node tools/room/prepare-textures.mjs <assetDir>
// Tints the CC0 scans to the colours of the real room and draws everything printed in it.
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const assetDir = process.argv[2];
const outDir = path.join(assetDir, "prepared");
await mkdir(outDir, { recursive: true });

const tintScan = async (scan, color, { gain, lift, size = 1024 }, name) => {
  // Two passes: sharp runs linear() before normalise() when they share a pipeline.
  const stretched = await sharp(path.join(assetDir, scan, "diff.jpg")).resize(size, size).greyscale().normalise().png().toBuffer();
  const grain = await sharp(stretched).linear(gain, lift).toColourspace("srgb").png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: color } })
    .composite([{ input: grain, blend: "multiply" }])
    .jpeg({ quality: 88 })
    .toFile(path.join(outDir, name));
};

// Work badges on the coat stand, newest first.
const BADGES = [
  ["Kantor Bahasa", "2026", "#1F3D6B"],
  ["Timedoor Academy", "2025 - 2026", "#C4502C"],
  ["Sekawan Media", "2024", "#1E6E63"],
  ["SAShop", "2024", "#7A2F5B"],
  ["Freelance", "2020 -", "#2B2A28"],
  ["Smart Data Integrasi", "2020", "#2F6EA8"],
];

// Stickers on the top drawer: [text, left, top, width, height, background, ink, tilt, corner radius]
const STICKERS = [
  ["React", 26, 34, 186, 86, "#14232B", "#8FDCF0", -4, 43],
  ["TypeScript", 226, 22, 250, 74, "#2C5F9E", "#FFFFFF", 2, 6],
  ["JavaScript", 498, 38, 232, 84, "#F0CF3C", "#1B1A17", -3, 6],
  ["Next.js", 752, 20, 196, 80, "#111111", "#FFFFFF", 3, 40],
  ["Tailwind", 52, 146, 214, 72, "#E8F4F3", "#17706E", 4, 10],
  ["Laravel", 288, 128, 220, 96, "#D5402B", "#FFFFFF", -5, 10],
  ["PHP", 528, 146, 142, 92, "#5B5F97", "#FFFFFF", 4, 46],
  ["HTML5", 690, 132, 164, 78, "#E2612E", "#FFFFFF", -3, 6],
  ["CSS3", 868, 124, 132, 92, "#FFFFFF", "#22548F", 6, 8],
  ["Figma", 84, 250, 168, 82, "#2B2A28", "#F4A58A", -4, 41],
  ["Git", 280, 252, 116, 80, "#F5E9D8", "#B7401F", 5, 6],
  ["Postman", 424, 262, 212, 72, "#F2743A", "#FFFFFF", -2, 36],
  ["Gorontalo", 664, 240, 258, 88, "#1B4B43", "#F2D79A", 3, 6],
];

const dataUrl = async (file, type) => `data:${type};base64,${(await readFile(file)).toString("base64")}`;
const portrait = await dataUrl("src/assets/portrait.webp", "image/webp");
const logos = await Promise.all(
  ["UNIVERSITASNEGERIGORONTALO", "UNIVERSITASBRAWIJAYA", "SMKNEGERI1LIMBOTO"].map((name) => dataUrl(`src/assets/education/${name}.png`, "image/png")),
);
const font = await dataUrl("node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2", "font/woff2");
const fontFace = `@font-face { font-family: S; src: url(${font}); font-weight: 400 900; }`;

const html = `<style>
${fontFace}
* { margin: 0; box-sizing: border-box; font-family: S; }
#badges { width: 1024px; height: 1024px; display: grid; grid-template: repeat(2, 512px) / repeat(3, 1fr); }
#badges div { background: #FBFAF6; color: #23211E; text-align: center; }
#badges header { height: 176px; }
#badges i { display: block; width: 116px; height: 116px; margin: -72px auto 26px; border-radius: 50%; background: #D9D4C8; border: 8px solid #FBFAF6; }
#badges b { display: block; padding: 0 18px; font-size: 48px; line-height: 1; font-weight: 780; letter-spacing: -.02em; }
#badges span { display: block; margin-top: 20px; font-size: 34px; }
/* Picture rectangles are mirrored in furnish.py: PICTURE_FRAMES. */
#pictures { width: 2048px; height: 1024px; position: relative; background: #F3EFE6; }
#pictures > * { position: absolute; display: flex; align-items: center; justify-content: center; }
#pictures img { width: 100%; height: 100%; object-fit: cover; }
#pictures .logo img { width: 62%; height: 62%; object-fit: contain; }
#pictures .card { flex-direction: column; background: #24403A; color: #F3EFE6; font-weight: 700; font-size: 58px; line-height: 1.08; text-align: center; }
#pictures .card span { font-size: 34px; font-weight: 500; margin-top: 22px; }
#stickers { position: relative; width: 1024px; height: 384px; background: #EFEDE6; overflow: hidden; }
#stickers div { position: absolute; display: flex; align-items: center; justify-content: center; font-weight: 800; letter-spacing: -.02em; border: 5px solid #FFFFFF; }
#clock { width: 1024px; height: 1024px; position: relative; background: #F4F3EF; color: #2B2B2B; }
#clock b { position: absolute; transform: translate(-50%, -50%); font-size: 118px; font-weight: 700; }
canvas { display: block; }
</style>
<div id="badges">${BADGES.map(([name, years, color]) => `<div><header style="background:${color}"></header><i></i><b>${name}</b><span>${years}</span></div>`).join("")}</div>
<div id="pictures"><div style="left:0;top:0;width:640px;height:640px"><img src="${portrait}"></div>${logos.map((logo, i) => `<div class="logo" style="left:${640 + i * 416}px;top:0;width:416px;height:512px"><img src="${logo}"></div>`).join("")}<div class="card" style="left:0;top:640px;width:512px;height:352px">Junior Web<br>Developer<span>VSGA 2021, 2022</span></div></div>
<div id="stickers">${STICKERS.map(([text, left, top, width, height, background, ink, tilt, radius]) => `<div style="left:${left}px;top:${top}px;width:${width}px;height:${height}px;background:${background};color:${ink};transform:rotate(${tilt}deg);border-radius:${radius}px;font-size:${Math.min(height * 0.56, (width / text.length) * 1.55)}px">${text}</div>`).join("")}</div>
<div id="clock">${Array.from({ length: 12 }, (_, i) => `<b style="left:${512 + Math.sin(((i + 1) * Math.PI) / 6) * 368}px;top:${512 - Math.cos(((i + 1) * Math.PI) / 6) * 368}px">${i + 1}</b>`).join("")}</div>
<canvas id="tiles" width="1024" height="1024"></canvas>
<canvas id="curtain" width="512" height="1024"></canvas>
<canvas id="shutter" width="512" height="1024"></canvas>
<canvas id="fleece" width="1024" height="1024"></canvas>
<canvas id="tote" width="512" height="640"></canvas>
<script>
let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const brush = (id) => document.getElementById(id).getContext("2d");
const blob = (c, x, y, rx, ry, turn, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };

// Glossy ceramic with soft marbled swirls, two by two tiles
const tiles = brush("tiles");
tiles.fillStyle = "#A8A79C"; tiles.fillRect(0, 0, 1024, 1024);
for (let tx = 0; tx < 2; tx++) for (let ty = 0; ty < 2; ty++) {
  const x = tx * 512 + 3, y = ty * 512 + 3;
  tiles.save(); tiles.beginPath(); tiles.rect(x, y, 506, 506); tiles.clip();
  tiles.fillStyle = "hsl(62 9% " + (84 + random() * 2) + "%)"; tiles.fillRect(x, y, 506, 506);
  tiles.filter = "blur(9px)";
  for (let i = 0; i < 9; i++) {
    tiles.strokeStyle = i % 2 ? "rgba(150,152,138,.16)" : "rgba(255,255,250,.34)"; tiles.lineWidth = 12 + random() * 40;
    tiles.beginPath(); tiles.moveTo(x - 60, y + random() * 506);
    tiles.bezierCurveTo(x + 150, y + random() * 700 - 100, x + 330, y + random() * 700 - 100, x + 570, y + random() * 506); tiles.stroke();
  }
  tiles.restore();
}

// Grey satin with looping lines and plum circles
const curtain = brush("curtain");
curtain.fillStyle = "#A9A6AC"; curtain.fillRect(0, 0, 512, 1024);
for (let i = 0; i < 512; i += 3) { curtain.fillStyle = "rgba(60,56,66," + random() * .12 + ")"; curtain.fillRect(i, 0, 2, 1024); }
curtain.strokeStyle = "rgba(52,46,56,.75)"; curtain.lineWidth = 5;
for (let i = 0; i < 7; i++) { curtain.beginPath(); curtain.ellipse(random() * 512, random() * 1024, 70 + random() * 80, 130 + random() * 120, random() * 3, 0, 5.2); curtain.stroke(); }
for (const [x, y, r] of [[120, 150, 62], [390, 330, 74], [90, 520, 52], [330, 640, 60], [430, 890, 70], [150, 860, 46]]) blob(curtain, x, y, r, r, 0, "#6B2C46");

// PVC panels on the shutter: white with a wood-like shimmer, the middle one pale blue with stars
const shutter = brush("shutter");
shutter.fillStyle = "#ECEEEC"; shutter.fillRect(0, 0, 512, 1024);
for (let i = 0; i < 150; i++) { shutter.strokeStyle = "rgba(150,155,155," + random() * .22 + ")"; shutter.beginPath(); const x = random() * 512; shutter.moveTo(x, 0); shutter.bezierCurveTo(x + 14, 340, x - 14, 680, x, 1024); shutter.stroke(); }
shutter.fillStyle = "#A9D2DF"; shutter.fillRect(186, 0, 150, 1024);
shutter.strokeStyle = "rgba(255,255,255,.95)"; shutter.lineWidth = 2;
for (let i = 0; i < 46; i++) { const x = 196 + random() * 130, y = random() * 1024, r = 5 + random() * 15; for (let a = 0; a < 4; a++) { const t = a * Math.PI / 4; shutter.beginPath(); shutter.moveTo(x - Math.cos(t) * r, y - Math.sin(t) * r); shutter.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); shutter.stroke(); } }
shutter.fillStyle = "rgba(120,130,132,.7)"; for (const x of [184, 336]) shutter.fillRect(x, 0, 3, 1024);

// Red fleece with yellow dots
const fleece = brush("fleece");
fleece.fillStyle = "#B8141F"; fleece.fillRect(0, 0, 1024, 1024);
for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) blob(fleece, x * 256 + (y % 2 ? 192 : 64), y * 256 + 128, 46, 46, 0, y % 2 ? "#F0BE2C" : "#1D1A1B");
for (let i = 0; i < 60000; i++) { fleece.fillStyle = random() > .5 ? "rgba(255,190,180,.1)" : "rgba(40,0,0,.13)"; fleece.fillRect(random() * 1024, random() * 1024, 2, 5); }

// Canvas tote with a woven-pattern band
const tote = brush("tote");
tote.fillStyle = "#E6DECB"; tote.fillRect(0, 0, 512, 640);
for (let i = 0; i < 640; i += 4) { tote.fillStyle = "rgba(120,100,70," + random() * .12 + ")"; tote.fillRect(0, i, 512, 2); }
for (const [top, color] of [[190, "#1F6B63"], [310, "#C4532B"], [430, "#1F6B63"]]) for (let x = 0; x < 8; x++) {
  const cx = x * 64 + 32, cy = top + 50;
  for (const [r, c] of [[46, color], [28, "#E6DECB"], [14, "#2B2A28"]]) { tote.fillStyle = c; tote.beginPath(); tote.moveTo(cx, cy - r); tote.lineTo(cx + r * .68, cy); tote.lineTo(cx, cy + r); tote.lineTo(cx - r * .68, cy); tote.fill(); }
}
tote.fillStyle = "#2B2A28"; for (const y of [176, 296, 416, 536]) tote.fillRect(0, y, 512, 5);
</script>`;

const drawPrints = async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 2100, height: 9000 } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  for (const id of ["badges", "pictures", "stickers", "clock", "tiles", "curtain", "shutter", "fleece", "tote"]) {
    await page.locator(`#${id}`).screenshot({ path: path.join(outDir, `${id}.png`) });
  }
  await browser.close();
};

// The paper in the green folder is the first page of the real CV.
const drawCv = async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  const files = {
    "pdf.mjs": ["node_modules/pdfjs-dist/build/pdf.min.mjs", "text/javascript"],
    "worker.mjs": ["node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "text/javascript"],
    "cv.pdf": ["public/CV_Mohamad Agung Saputra_English_Ver.pdf", "application/pdf"],
  };
  await page.route("http://room.test/**", async (route) => {
    const file = files[path.basename(route.request().url())];
    await route.fulfill(file ? { body: await readFile(file[0]), contentType: file[1] } : { body: "<canvas></canvas>", contentType: "text/html" });
  });
  await page.goto("http://room.test/");
  const image = await page.evaluate(async () => {
    const pdfjs = await import("http://room.test/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "http://room.test/worker.mjs";
    const sheet = await (await pdfjs.getDocument("http://room.test/cv.pdf").promise).getPage(1);
    const viewport = sheet.getViewport({ scale: 1024 / sheet.getViewport({ scale: 1 }).height });
    const canvas = document.querySelector("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await sheet.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await browser.close();
  // The phone number is not for everyone who walks past the desk, so a flat bar takes its place.
  const phoneNumber = { left: 193, top: 66, width: 87, height: 15 };
  const bar = await sharp({ create: { width: phoneNumber.width, height: phoneNumber.height, channels: 3, background: "#D5D5D5" } }).png().toBuffer();
  await sharp(Buffer.from(image, "base64")).resize(724, 1024, { fit: "fill" }).composite([{ input: bar, left: phoneNumber.left, top: phoneNumber.top }]).jpeg({ quality: 88 }).toFile(path.join(outDir, "cv.jpg"));
};

const copyScan = (scan, name) =>
  sharp(path.join(assetDir, scan, "diff.jpg")).modulate({ brightness: 1.12 }).jpeg({ quality: 86 }).toFile(path.join(outDir, name));

const copyRelief = (scan, name, size = 1024) =>
  sharp(path.join(assetDir, scan, "nor.jpg")).resize(size, size).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(path.join(outDir, name));

// Turns a height function into a normal map that repeats at its edges.
const drawRelief = async (size, height, strength, name) => {
  const heights = Float32Array.from({ length: size * size }, (_, i) => height(i % size, Math.floor(i / size), size));
  const read = (x, y) => heights[((y + size) % size) * size + ((x + size) % size)];
  const pixels = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const slope = [(read(x - 1, y) - read(x + 1, y)) * strength, (read(x, y + 1) - read(x, y - 1)) * strength, 1];
      const length = Math.hypot(...slope);
      slope.forEach((value, axis) => { pixels[(y * size + x) * 3 + axis] = Math.round((value / length / 2 + 0.5) * 255); });
    }
  }
  await sharp(pixels, { raw: { width: size, height: size, channels: 3 } }).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(path.join(outDir, name));
};

// Blurred noise, built by wrapping so it tiles
const drawTufts = async () => {
  const size = 512;
  const noise = Buffer.from(Uint8Array.from({ length: size * size }, (_, i) => (Math.imul(i ^ 0x5bd1e995, 2654435761) >>> 24)));
  const tiled = await sharp({ create: { width: size * 3, height: size * 3, channels: 3, background: "#000" } })
    .composite([{ input: await sharp(noise, { raw: { width: size, height: size, channels: 1 } }).png().toBuffer(), tile: true, gravity: "northwest" }]).png().toBuffer();
  const soft = await sharp(tiled).blur(2.2).extract({ left: size, top: size, width: size, height: size }).greyscale().normalise().raw().toBuffer();
  await drawRelief(size, (x, y) => soft[y * size + x] / 255, 3.2, "fleece-relief.jpg");
};

// Mopped tiles are never evenly shiny: faint streaks and dull grout. Brighter means rougher.
const drawGloss = async () => {
  const grout = Array.from({ length: 2 }, (_, i) => `<rect x="${i * 512 - 3}" width="6" height="1024"/><rect y="${i * 512 - 3}" width="1024" height="6"/>`).join("");
  const smears = Array.from({ length: 26 }, (_, i) => {
    const x = (i * 379) % 1024, y = (i * 211) % 1024;
    return `<ellipse cx="${x}" cy="${y}" rx="${70 + (i * 37) % 130}" ry="${14 + (i * 13) % 30}" transform="rotate(${(i * 47) % 180} ${x} ${y})" opacity="${0.3 + (i % 5) * 0.1}"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#101010"/><g fill="#343434" filter="url(#b)">${smears}</g><g fill="#9a9a9a">${grout}<rect x="1021" width="3" height="1024"/><rect y="1021" width="1024" height="3"/></g><filter id="b"><feGaussianBlur stdDeviation="16"/></filter></svg>`;
  await sharp(Buffer.from(svg)).resize(512, 512).removeAlpha().jpeg({ quality: 88 }).toFile(path.join(outDir, "tiles-gloss.jpg"));
};

await Promise.all([
  copyRelief("painted_plaster_wall", "wall-relief.jpg"),
  copyRelief("rough_linen", "weave-relief.jpg", 512),
  copyRelief("oak_veneer_01", "wood-relief.jpg", 512),
  drawTufts(),
  drawGloss(),
  tintScan("painted_plaster_wall", "#EFE2BB", { gain: 0.13, lift: 220 }, "wall.jpg"),
  tintScan("rough_linen", "#B3178C", { gain: 0.16, lift: 214, size: 512 }, "sheet.jpg"),
  tintScan("rough_linen", "#3C3C44", { gain: 0.5, lift: 128, size: 512 }, "black-cloth.jpg"),
  tintScan("rough_linen", "#E5671E", { gain: 0.35, lift: 166, size: 512 }, "towel.jpg"),
  tintScan("oak_veneer_01", "#5B4236", { gain: 0.5, lift: 128, size: 512 }, "dark-wood.jpg"),
  tintScan("oak_veneer_01", "#D9A55F", { gain: 0.3, lift: 175, size: 512 }, "maple.jpg"),
  tintScan("oak_veneer_01", "#5A2B1B", { gain: 0.5, lift: 120, size: 512 }, "carved-wood.jpg"),
  copyScan("oak_veneer_01", "oak.jpg"),
  copyScan("plastered_wall_04", "neighbour.jpg"),
  copyScan("worn_corrugated_iron", "zinc.jpg"),
  drawPrints(),
  drawCv(),
]);
