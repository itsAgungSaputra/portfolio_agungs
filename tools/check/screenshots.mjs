// Usage: node tools/check/screenshots.mjs <outDir> [width]x[height] [day|night] [hash,hash,...]
import { chromium } from "playwright-core";

const [outDir, viewport = "1440x900", light = "day", hashes = ""] = process.argv.slice(2);
const [width, height] = viewport.split("x").map(Number);
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });
const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 900 });
await context.addInitScript((theme) => {
  localStorage.setItem("theme", theme);
  localStorage.setItem("language", "id");
}, light === "day" ? "light" : "dark");
const page = await context.newPage();
page.on("console", (message) => ["error", "warning"].includes(message.type()) && console.log(message.type(), message.text().slice(0, 600)));
page.on("pageerror", (error) => console.log("pageerror", error.message));

const [first, ...rest] = hashes.split(",");
const save = async (hash) => {
  await page.screenshot({ path: `${outDir}/${(hash || "intro").replace("/", "-")}-${width}-${light}.png` });
  console.log("saved", hash || "intro");
};
await page.goto(`http://localhost:5199/${first && `#${first}`}`, { timeout: 60000 });
await page.waitForSelector("canvas", { timeout: 45000 });
await page.waitForFunction(() => !document.querySelector(".room-loading, .wake-up button:disabled"), null, { timeout: 45000 });
await page.waitForTimeout(2500);
if ((await page.locator("canvas").count()) === 0) throw new Error("The room fell back to the text version");
await save(first);
// Later spots reuse the loaded room, the way a visitor would.
for (const hash of rest) {
  await page.evaluate((next) => { window.location.hash = next; }, hash);
  await page.waitForTimeout(2300);
  await save(hash);
}
await browser.close();
