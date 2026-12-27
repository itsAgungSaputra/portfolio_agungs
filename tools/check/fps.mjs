// Usage: node tools/check/fps.mjs   Frame rate while the camera walks between stops, in a visible window.
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome", headless: false });
const page = await browser.newPage({ viewport: { width: 1366, height: 700 } });
await page.goto("http://localhost:5199/#room/desk");
await page.waitForSelector("canvas", { timeout: 45000 });
await page.waitForFunction(() => !document.querySelector(".room-loading"), null, { timeout: 45000 });
await page.waitForTimeout(3000);
const report = await page.evaluate(async () => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const gpu = gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL);
  const gaps = [];
  for (const stop of ["music", "frames", "shelf", "bed", "desk"]) {
    window.location.hash = `room/${stop}`;
    const end = performance.now() + 1000;
    let last = await new Promise(requestAnimationFrame);
    while (performance.now() < end) {
      const now = await new Promise(requestAnimationFrame);
      gaps.push(now - last);
      last = now;
    }
  }
  gaps.sort((a, b) => a - b);
  const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  return { gpu, averageFps: Math.round(1000 / mean), slowest5PercentFps: Math.round(1000 / gaps[Math.floor(gaps.length * 0.95)]) };
});
console.log(report);
await browser.close();
