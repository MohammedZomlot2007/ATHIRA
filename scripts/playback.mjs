// Optional end-to-end check after npm run build. Requires Playwright.
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = process.argv[2]
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 0 } });
const url = process.argv[2] || server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      "--disable-gpu",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-gpu-watchdog",
    ],
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + " " + r.url().split("/").pop());
  });
  await page.goto(url);
  const start = page.locator(".cinema"),
    pause = page.locator(".film-pause");
  await start.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1400);
  const progress = () =>
    page.locator(".film-meter").evaluate((e) => e.style.transform);
  await start.click();
  await pause.waitFor();
  await page.waitForTimeout(2700);
  await pause.click();
  await page.waitForSelector(".journey[data-pause=true]");
  const held = await progress();
  await page.waitForTimeout(700);
  assert.equal(await progress(), held);
  console.log("Paused", held);
  await pause.click();
  await page.waitForTimeout(600);
  assert.notEqual(await progress(), held);
  const scenes = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const stage = document.querySelector(".stage");
        const seen = new Set([stage.dataset.scene]);
        const check = setInterval(() => {
          seen.add(stage.dataset.scene);
          if (!document.querySelector(".film-pause")) {
            clearInterval(check);
            resolve([...seen]);
          }
        }, 100);
        setTimeout(() => {
          clearInterval(check);
          resolve([...seen]);
        }, 95000);
      }),
  );
  assert.deepEqual(scenes, ["0", "1", "2", "3", "4", "5"]);
  await page.waitForSelector('.stage[data-scene="5"]:not([data-moving])');
  await page.waitForFunction(() => !document.fullscreenElement);
  assert.ok(
    Number(await page.locator(".stage").getAttribute("data-position")) > 0.999,
  );
  console.log("Completed chapters", scenes);
  await start.click();
  await pause.waitFor();
  await page.waitForTimeout(3800);
  await page.mouse.wheel(0, 220);
  await start.waitFor();
  await page.waitForTimeout(850);
  const position = Number(
    await page.locator(".stage").getAttribute("data-position"),
  );
  assert.ok(position > 0 && position < 0.25);
  console.log("Manual control resumed at", position);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server?.close();
}
