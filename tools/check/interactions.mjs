// Usage: node tools/check/interactions.mjs [group,group]   (needs the dev server on port 5199)
import { chromium } from "playwright-core";

const URL = "http://localhost:5199/";
// Where the ring in front of the desk appears when looking from the bed at 1440x900.
const FLOOR_RING = { x: 491, y: 788 };
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });
const results = [];
const check = (group, name, passed, detail = "") => {
  results.push(passed);
  console.log(`${passed ? "PASS" : "FAIL"} [${group}] ${name} ${detail}`);
};

const open = async (group, path = "", options = {}, setup) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  await context.addInitScript(() => {
    localStorage.setItem("language", "id");
    localStorage.setItem("theme", "light");
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await setup?.(page);
  await page.goto(URL + path);
  return { page, errors, hash: () => page.evaluate(() => window.location.hash), close: () => context.close(), group };
};
const dialog = (page) => page.getByRole("dialog");
// The room is a few megabytes, so wait for it to be there instead of guessing how long that takes.
const roomLoaded = async (page) => {
  await page.waitForSelector("canvas", { timeout: 40000 });
  await page.waitForFunction(() => !document.querySelector(".room-loading"), null, { timeout: 40000 });
  await page.waitForTimeout(1500);
};

const pointer = async () => {
  const { page, errors, hash, close } = await open("pointer");
  await page.getByRole("button", { name: "Bangun" }).click({ timeout: 40000 });
  await page.waitForTimeout(2200);
  const before = await page.screenshot();
  await page.mouse.move(700, 600);
  await page.mouse.down();
  await page.mouse.move(400, 600, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  check("pointer", "drag turns the view without opening anything", !before.equals(await page.screenshot()) && (await hash()) === "");
  await page.goto(`${URL}?reset#room/desk`);
  await roomLoaded(page);
  await page.mouse.click(592, 455);
  await dialog(page).waitFor({ timeout: 8000 });
  check("pointer", "clicking the 3D laptop opens projects", (await hash()) === "#portfolio");
  await page.waitForTimeout(1500);
  await page.mouse.click(300, 800);
  await page.waitForTimeout(400);
  check("pointer", "clicking the room closes the panel", (await dialog(page).count()) === 0 && (await hash()) === "#room/desk");
  await page.getByRole("button", { name: "Kembali ke kasur" }).click();
  await page.waitForTimeout(2200);
  await page.mouse.click(FLOOR_RING.x, FLOOR_RING.y);
  await page.waitForTimeout(1500);
  check("pointer", "clicking a floor ring walks there", /^#room\/(?!bed)/.test(await hash()), await hash());
  check("pointer", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

const keyboard = async () => {
  const { page, errors, hash, close } = await open("keyboard");
  await page.getByRole("button", { name: "Bangun" }).waitFor({ timeout: 40000 });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  const names = ["portfolio", "cv", "experience", "skills", "education", "contact", "guitar", "music"];
  for (const [position, id] of names.entries()) {
    const focused = await page.evaluate(() => document.activeElement.id);
    if (focused !== "room-menu-button") check("keyboard", `focus returns to the menu before ${id}`, false, focused);
    await page.keyboard.press("Enter");
    for (let i = 0; i <= position; i += 1) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await dialog(page).waitFor({ timeout: 5000 });
    for (let i = 0; i < 14; i += 1) await page.keyboard.press("Tab");
    const isTrapped = await page.evaluate(() => Boolean(document.activeElement.closest("[role=dialog]")));
    const opened = await hash();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    check("keyboard", `${id}: opens, traps focus, Escape closes`, opened === `#${id}` && isTrapped && (await dialog(page).count()) === 0, opened);
  }
  check("keyboard", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

const routes = async () => {
  const { page, errors, hash, close } = await open("routes", "#portfolio/simikom");
  await dialog(page).waitFor({ timeout: 40000 });
  check("routes", "deep link opens one project", await dialog(page).getByRole("heading", { name: /SIMIKOM/ }).isVisible());
  await dialog(page).getByRole("button", { name: "Semua proyek" }).click();
  await dialog(page).getByRole("button", { name: /KSL UNG/ }).click();
  await page.goBack();
  await page.waitForTimeout(200);
  check("routes", "browser back returns to the list", (await hash()) === "#portfolio");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Jadikan malam" }).click();
  check("routes", "light switch", await page.evaluate(() => document.documentElement.classList.contains("dark") && localStorage.theme === "dark"));
  await page.getByRole("button", { name: "English" }).click();
  check("routes", "language switch", (await page.getByRole("button", { name: "What's in the room" }).isVisible()) && (await page.evaluate(() => document.documentElement.lang)) === "en");
  check("routes", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

const goingBack = async () => {
  const { page, errors, hash, close } = await open("back");
  await page.getByRole("button", { name: "Bangun" }).click({ timeout: 40000 });
  await page.waitForTimeout(1500);
  const openFromMenu = async (name) => {
    await page.getByRole("button", { name: "Isi kamar" }).click();
    await page.getByRole("navigation").getByRole("button", { name }).click();
    await dialog(page).waitFor({ timeout: 5000 });
  };
  await openFromMenu(/Yang saya bangun/);
  await dialog(page).getByRole("button", { name: /KSL UNG/ }).click();
  await dialog(page).getByRole("button", { name: "Kembali ke kasur" }).click();
  await page.waitForTimeout(400);
  check("back", "closing the laptop opened from bed returns to bed", (await dialog(page).count()) === 0 && (await hash()) === "", await hash());
  await openFromMenu(/Tempat saya bekerja/);
  await page.goBack();
  await page.waitForTimeout(400);
  check("back", "the browser's Back closes a panel", (await dialog(page).count()) === 0 && (await hash()) === "", await hash());
  await page.goto(`${URL}?deep#portfolio/thu`);
  await dialog(page).waitFor({ timeout: 40000 });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  check("back", "a deep link closes into the room", (await dialog(page).count()) === 0 && (await hash()) === "#room/desk", await hash());
  await page.goto(`${URL}?switch#portfolio/simikom`);
  await dialog(page).waitFor({ timeout: 40000 });
  await dialog(page).getByRole("link", { name: "Versi web" }).click();
  await page.waitForURL(/view=web#portfolio\/simikom$/, { timeout: 8000 });
  check("back", "switching versions keeps the open project", true);
  check("back", "no console errors", errors.length === 0, errors.join(" | "));
  await close();
};

const firstVisit = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const sounds = [];
  page.on("response", (response) => response.url().endsWith(".mp3") && sounds.push(`${response.url().split("/").pop()} ${response.status()}`));
  await page.goto(URL);
  await page.getByRole("button", { name: "Wake up" }).waitFor({ timeout: 40000 });
  check("first visit", "starts in the morning, silent until woken", (await page.evaluate(() => !document.documentElement.classList.contains("dark"))) && sounds.length === 0);
  await page.getByRole("button", { name: "Wake up" }).click();
  await page.waitForTimeout(2500);
  check("first visit", "birds play after waking up", sounds.join() === "morning.mp3 200", sounds.join());
  await page.getByRole("button", { name: "Sound off" }).click();
  check("first visit", "sound can be turned off and stays off", (await page.getByRole("button", { name: "Sound on" }).isVisible()) && (await page.evaluate(() => localStorage.sound)) === "off");
  await context.close();
};

const form = async () => {
  let reply = { success: true };
  const { page, close } = await open("form", "#contact", {}, (target) =>
    target.route("https://api.web3forms.com/**", (route) => route.fulfill({ json: reply })));
  await dialog(page).waitFor({ timeout: 40000 });
  check("form", "the work status is shown", await dialog(page).getByText("Terbuka untuk Bekerja").isVisible());
  const send = async () => {
    await page.getByLabel("Nama Anda").fill("Uji");
    await page.getByLabel("Email Anda").fill("uji@example.com");
    await page.getByLabel("Pesan", { exact: true }).fill("Halo");
    await page.getByRole("button", { name: "Kirim Pesan" }).click();
  };
  await send();
  await page.getByText("Pesan terkirim").waitFor({ timeout: 4000 });
  check("form", "success message (mocked)", true);
  reply = { success: false };
  await send();
  await page.getByText("Pesan gagal terkirim").waitFor({ timeout: 4000 });
  check("form", "failure message (mocked), text kept", (await page.getByLabel("Pesan", { exact: true }).inputValue()) === "Halo");
  await close();
};

const fallbacks = async () => {
  const noGl = await open("fallback", "", {}, (page) =>
    page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
        return type.startsWith("webgl") ? null : original.call(this, type, ...rest);
      };
    }));
  await noGl.page.getByText("Perangkat ini tidak bisa menampilkan kamar 3D").waitFor({ timeout: 40000 });
  check("fallback", "no WebGL shows the text version", noGl.errors.length === 0, noGl.errors.join(" | "));
  await noGl.close();

  const text = await open("fallback", "?view=text");
  await text.page.getByRole("link", { name: "Masuk ke kamar 3D" }).waitFor({ timeout: 40000 });
  check("fallback", "text version", text.errors.length === 0, text.errors.join(" | "));
  await text.close();

  const phone = await open("fallback", "#experience", { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" });
  await dialog(phone.page).waitFor({ timeout: 40000 });
  const overflow = await phone.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("fallback", "phone with reduced motion, no sideways scroll", overflow <= 0 && phone.errors.length === 0, phone.errors.join(" | "));
  await phone.close();
};

const missingAssets = async () => {
  const { page, close } = await open("assets", "", {}, (target) => target.route("**/room/room*.glb", (route) => route.abort()));
  await page.getByText("Perangkat ini tidak bisa menampilkan kamar 3D").waitFor({ timeout: 40000 });
  check("assets", "a model that fails to load shows the text version", true);
  await close();
};

const groups = { pointer, keyboard, routes, goingBack, firstVisit, form, fallbacks, missingAssets };
const wanted = process.argv[2]?.split(",") ?? Object.keys(groups);
// Three pages at a time: more than that starves a small GPU and the waits time out.
const outcomes = [];
for (let i = 0; i < wanted.length; i += 3) {
  outcomes.push(...(await Promise.allSettled(wanted.slice(i, i + 3).map((name) => groups[name]()))));
}
outcomes.filter(({ status }) => status === "rejected").forEach(({ reason }) => check("run", "crashed", false, reason.message));
console.log(`${results.filter(Boolean).length}/${results.length} passed`);
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
