// Usage: node tools/check/web.mjs [group,group]   (needs `npm run build` and `npx vite preview --port 4199`)
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const URL = "http://localhost:4199/";
const PROJECTS = ["thu", "geolocation", "simikom", "ksl"];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });
const results = [];
const check = (group, name, passed, detail = "") => {
  results.push(Boolean(passed));
  console.log(`${passed ? "PASS" : "FAIL"} [${group}] ${name} ${detail}`);
};

const open = async (path = "?view=web", { base = URL, isFirstVisit = false, setup, ...options } = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  await context.addInitScript((isSeen) => {
    localStorage.setItem("language", "id");
    localStorage.setItem("theme", "light");
    if (isSeen) localStorage.setItem("web-intro-seen", "yes");
  }, !isFirstVisit);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await setup?.(page);
  await page.goto(base + path);
  await page.waitForSelector(".opening-stage", { timeout: 30000 });
  return { page, errors, close: () => context.close() };
};
const hash = (page) => page.evaluate(() => window.location.hash);
const settle = async (page) => {
  let last = -1;
  for (let i = 0; i < 40; i += 1) {
    const now = await page.evaluate(() => window.scrollY);
    if (now === last) return;
    last = now;
    await page.waitForTimeout(150);
  }
};
const topOf = (page, id) => page.evaluate((target) => Math.round(document.getElementById(target).getBoundingClientRect().top), id);

const navigation = async () => {
  const { page, errors, close } = await open();
  await page.waitForTimeout(800);
  const requests = await page.evaluate(() => performance.getEntriesByType("resource").map(({ name }) => name));
  check("navigation", "the 3D room is not downloaded", !requests.some((name) => /RoomExperience|\.glb|lightmap/.test(name)));
  for (const [name, id] of [["Portofolio", "portfolio"], ["Pengalaman", "experience"], ["Keahlian", "skills"], ["Kontak", "contact"]]) {
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(500);
    await page.locator(".web-nav-links").getByRole("link", { name }).click();
    await page.waitForTimeout(300);
    await settle(page);
    const top = await topOf(page, id);
    check("navigation", `menu leads to ${id}`, Math.abs(top) < 4 || id === "contact", `${top}px`);
  }
  const links = await page.$$eval("a[href]", (all) => all.map((link) => link.getAttribute("href")));
  const missing = await page.evaluate((all) => all.filter((href) => href.startsWith("#") && !document.querySelector(href)), links);
  check("navigation", "every in-page link has a target", missing.length === 0, missing.join());
  for (const file of links.filter((href) => href.endsWith(".pdf"))) {
    const response = await page.request.get(new globalThis.URL(file, URL).href);
    check("navigation", "CV opens", response.ok() && response.headers()["content-type"].includes("pdf"));
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  await page.getByRole("button", { name: "English" }).click();
  check("navigation", "language", await page.getByRole("link", { name: "Experience" }).isVisible());
  await page.getByRole("button", { name: "Dark theme" }).click();
  check("navigation", "theme", await page.evaluate(() => document.documentElement.classList.contains("dark")));
  check("navigation", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

const projects = async () => {
  const { page, errors, close } = await open("?view=web#portfolio");
  await page.waitForTimeout(1500);
  for (const [index, id] of PROJECTS.entries()) {
    await page.locator(".wheel-index button").nth(index).click();
    await page.waitForTimeout(1500);
    const button = page.locator(".wheel-project:not([inert]) button");
    await button.click();
    await page.getByRole("dialog").waitFor();
    const opened = await hash(page);
    await page.waitForTimeout(900);
    for (let i = 0; i < 9; i += 1) await page.keyboard.press("Tab");
    const isTrapped = await page.evaluate(() => Boolean(document.activeElement.closest("[role=dialog]")));
    if (index % 2) await page.goBack();
    else await page.keyboard.press("Escape");
    await page.waitForTimeout(1100);
    const isClosed = (await page.getByRole("dialog").count()) === 0;
    const isFocusBack = await page.evaluate(() => Boolean(document.activeElement.closest(".wheel-project")));
    check("projects", `${id}: opens, keeps focus, ${index % 2 ? "Back" : "Escape"} closes`, opened === `#portfolio/${id}` && isTrapped && isClosed && isFocusBack, `${opened} ${isTrapped} ${isClosed} ${isFocusBack}`);
  }
  // Clicking the picture itself, and dragging to the previous one
  await page.mouse.click(720, 330);
  await page.getByRole("dialog").waitFor({ timeout: 3000 });
  check("projects", "clicking the picture opens it", (await hash(page)) === "#portfolio/ksl", await hash(page));
  await page.getByRole("button", { name: /Proyek berikutnya/ }).click();
  await page.waitForTimeout(300);
  check("projects", "next project", (await hash(page)) === "#portfolio/thu", await hash(page));
  await page.getByRole("button", { name: "Kembali ke halaman" }).click();
  await page.waitForTimeout(1200);
  check("projects", "one Back is enough after browsing", (await page.getByRole("dialog").count()) === 0 && !(await hash(page)).includes("/"), await hash(page));
  await page.mouse.move(500, 330);
  await page.mouse.down();
  await page.mouse.move(1350, 330, { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(1500);
  const current = await page.locator(".wheel-index [aria-current]").textContent();
  check("projects", "dragging turns the wheel", current.includes("SIMIKOM"), current);
  check("projects", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

const deepLink = async () => {
  const { page, close } = await open("?view=web#portfolio/simikom");
  await page.getByRole("dialog").getByRole("heading", { name: "SIMIKOM", level: 2 }).waitFor({ timeout: 5000 });
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Kembali ke halaman" }).click();
  await page.waitForTimeout(900);
  check("deep link", "opens one project and closes onto the page", (await page.getByRole("dialog").count()) === 0 && (await hash(page)) === "#portfolio");
  await page.goto(`${URL}?view=web#portfolio/thu`);
  await page.reload();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await settle(page);
  check("deep link", "the page scrolls again afterwards", (await page.evaluate(() => window.scrollY)) > 5000);
  await page.getByRole("link", { name: "Masuk ke kamar 3D" }).click();
  await page.waitForURL((url) => !url.search.includes("view"), { timeout: 8000 });
  check("deep link", "the button leads to the room", true);
  await close();
};

const form = async () => {
  let reply = { success: true };
  const { page, close } = await open("?view=web#contact", { setup: (target) => target.route("https://api.web3forms.com/**", (route) => route.fulfill({ json: reply })) });
  const send = async () => {
    await page.getByLabel("Nama Anda").fill("Uji");
    await page.getByLabel("Email Anda").fill("uji@example.com");
    await page.getByLabel("Pesan", { exact: true }).fill("Halo");
    await page.getByRole("button", { name: "Kirim Pesan" }).click();
  };
  await page.getByRole("button", { name: "Kirim Pesan" }).click();
  check("form", "the work status is shown", await page.locator(".contact .web-status").isVisible());
  check("form", "empty form asks for a name", await page.evaluate(() => document.activeElement.id === "contact-name"));
  await send();
  await page.getByText("Pesan terkirim").waitFor({ timeout: 4000 });
  check("form", "success message (mocked)", true);
  reply = { success: false };
  await send();
  await page.getByText("Pesan gagal terkirim").waitFor({ timeout: 4000 });
  check("form", "failure message (mocked), text kept", (await page.getByLabel("Pesan", { exact: true }).inputValue()) === "Halo");
  await close();
};

const widths = async () => {
  for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    const { page, close } = await open("?view=web", { viewport: { width, height }, hasTouch: width < 860 });
    await page.waitForTimeout(500);
    const report = await page.evaluate(() => {
      const isSeen = (element) => element.checkVisibility({ visibilityProperty: true }) && !element.closest("[inert]");
      const small = [...document.querySelectorAll("a[href], button")].filter(isSeen).filter((element) => {
        const { width: w, height: h } = element.getBoundingClientRect();
        return (w < 24 || h < 44) && !element.closest(".web-skip");
      }).map((element) => element.textContent.trim().slice(0, 20) || element.className);
      return { overflow: document.documentElement.scrollWidth - window.innerWidth, small };
    });
    check("widths", `${width}px: no sideways scroll, targets big enough`, report.overflow <= 0 && report.small.length === 0, report.small.join(", "));
    await close();
  }
};

// Every job has to come fully into view, by wheel and by keyboard, however the chapter is laid out.
const journey = async () => {
  for (const [width, height] of [[1440, 900], [1352, 616], [390, 844]]) {
    const { page, close } = await open("?view=web#experience", { viewport: { width, height } });
    await page.waitForTimeout(1200);
    const jobs = await page.locator(".journey-job").count();
    const seen = new Set();
    for (let i = 0; i < 60 && seen.size < jobs; i += 1) {
      const inView = await page.$$eval(".journey-words", (all) => all.flatMap((words, index) => {
        const { left, right, top, bottom } = words.getBoundingClientRect();
        return left >= 0 && right <= window.innerWidth + 1 && top >= 0 && bottom <= window.innerHeight ? [index] : [];
      }));
      inView.forEach((index) => seen.add(index));
      if (i % 2) await page.keyboard.press("ArrowDown", { delay: 60 });
      else await page.mouse.wheel(0, 170);
      await page.waitForTimeout(110);
    }
    check("journey", `${width}x${height}: every job can be read in full`, seen.size === jobs, `${seen.size} of ${jobs}`);
    await close();
  }
};

// The words about a project may not run into its picture on any window.
const wheelFits = async () => {
  for (const [width, height] of [[1440, 900], [1352, 616], [1280, 560], [1024, 768], [768, 1024], [390, 844], [360, 640]]) {
    const { page, close } = await open("?view=web#portfolio", { viewport: { width, height } });
    await page.waitForTimeout(700);
    const gaps = [];
    for (const index of PROJECTS.keys()) {
      await page.locator(".wheel-index button").nth(index).click();
      await page.waitForTimeout(1500);
      gaps.push(await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const words = box(".wheel-project:not([inert]) .wheel-about");
        const name = box(".wheel-project:not([inert]) .wheel-name span");
        return Math.round(Math.min(words.top - box("[data-frame]").bottom, name.top - box("[data-frame]").bottom, box(".wheel-index").top - words.bottom, window.innerWidth - name.right));
      }));
    }
    check("wheel", `${width}x${height}: words clear of the picture and the list`, gaps.every((gap) => gap >= 0), `${gaps.join(", ")} px`);
    await close();
  }
};

// The first screen has to work on short windows too, such as a laptop with a crowded browser.
const firstScreen = async () => {
  for (const [width, height] of [[1352, 616], [1280, 560], [1920, 1080], [768, 1024], [390, 664], [844, 390]]) {
    const { page, close } = await open("?view=web", { viewport: { width, height } });
    await page.waitForTimeout(900);
    const report = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const name = box(".opening-name");
      const role = box(".opening-role");
      const status = box(".opening-foot .web-status");
      const pictures = [...document.querySelectorAll(".opening-picture")];
      const above = getComputedStyle(document.querySelector(".opening-title")).zIndex;
      return {
        clearOfMenu: name.top >= (document.querySelector(".web-nav-links").offsetHeight || document.querySelector(".web-menu-button").offsetHeight),
        clearOfRole: name.bottom <= role.top,
        fits: status.bottom <= window.innerHeight && role.bottom <= status.top && name.right <= window.innerWidth,
        inFront: pictures.every((picture) => (Number(getComputedStyle(picture).zIndex) || 0) < Number(above)),
      };
    });
    check("first screen", `${width}x${height}: name and role are fully readable`, Object.values(report).every(Boolean), JSON.stringify(report));
    await close();
  }
};

const phoneMenu = async () => {
  const { page, close } = await open("?view=web", { viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.getByRole("button", { name: "Menu" }).tap();
  await page.getByRole("dialog").getByRole("link", { name: "Kontak" }).tap();
  await page.waitForTimeout(400);
  await settle(page);
  check("phone", "menu closes and leads to the form", (await page.getByRole("dialog").count()) === 0 && Math.abs(await topOf(page, "contact")) < 6, `${await topOf(page, "contact")}px`);
  await close();
};

const still = async () => {
  const { page, errors, close } = await open("?view=web", { reducedMotion: "reduce" });
  await page.waitForTimeout(700);
  const faint = await page.evaluate(() => [...document.querySelectorAll("main :is(h1, h2, h3, p, li, a, button, dt, dd)")]
    .filter((element) => !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((element) => element.textContent.slice(0, 24)));
  check("still", "everything is visible without motion", faint.length === 0 && (await page.locator(".work-list li").count()) === 4 && (await page.locator("canvas").count()) === 0, faint.join(", "));
  await page.locator(".work-list button").first().click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check("still", "projects open and close", (await page.getByRole("dialog").count()) === 0);
  check("still", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

// Vite's preview server sends everything uncompressed, which the real host does not.
const serveCompressed = async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
  const server = createServer(async (request, response) => {
    const { pathname } = new globalThis.URL(request.url, "http://localhost");
    const file = pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1));
    const type = types[path.extname(file)] ?? "application/octet-stream";
    try {
      const bytes = await readFile(path.join("dist", path.normalize(file)));
      const isText = /text|svg/.test(type);
      response.writeHead(200, { "content-type": type, ...(isText && { "content-encoding": "gzip" }) });
      response.end(isText ? gzipSync(bytes) : bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => { server.listen(0, "127.0.0.1", resolve); });
  return server;
};

// A mid-range phone: slower processor, slow 4G, nothing cached.
const speed = async () => {
  const server = await serveCompressed();
  const { page, close } = await open("?view=web", {
    base: `http://127.0.0.1:${server.address().port}/`,
    isFirstVisit: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    setup: async (target) => {
      await target.addInitScript(() => {
        window.vitals = { lcp: 0, cls: 0 };
        new PerformanceObserver((list) => list.getEntries().forEach((entry) => { window.vitals.lcp = entry.startTime; window.vitals.what = entry.element?.className || entry.element?.tagName; })).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => list.getEntries().forEach((entry) => { window.vitals.cls += entry.value; })).observe({ type: "layout-shift", buffered: true });
        window.introEnd = new Promise((resolve) => {
          const timer = setInterval(() => document.querySelector(".opening-stage.is-open") && (clearInterval(timer), resolve(performance.now())), 30);
        });
      });
      const session = await target.context().newCDPSession(target);
      await session.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 204800, uploadThroughput: 96000 });
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    },
  });
  const introEnd = await page.evaluate(() => window.introEnd);
  await page.waitForTimeout(1500);
  const { lcp, cls, what } = await page.evaluate(() => window.vitals);
  check("speed", "largest paint under 2.5 s", lcp < 2500, `${Math.round(lcp)} ms (${what}), intro done at ${Math.round(introEnd)} ms`);
  check("speed", "layout stays put", cls < 0.05, cls.toFixed(3));
  await close();
  server.close();
};

const groups = { navigation, projects, deepLink, form, widths, firstScreen, journey, wheelFits, phoneMenu, still, speed };
const wanted = process.argv[2]?.split(",") ?? Object.keys(groups);
// The speed test runs by itself, or the others would slow it down.
const together = wanted.filter((name) => name !== "speed");
const outcomes = [];
for (let i = 0; i < together.length; i += 4) {
  outcomes.push(...(await Promise.allSettled(together.slice(i, i + 4).map((name) => groups[name]()))));
}
if (wanted.includes("speed")) outcomes.push(...(await Promise.allSettled([speed()])));
outcomes.filter(({ status }) => status === "rejected").forEach(({ reason }) => check("run", "crashed", false, reason.message));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
