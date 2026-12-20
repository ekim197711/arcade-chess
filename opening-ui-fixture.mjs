import { createServer } from "vite";
import { chromium } from "file:///C:/Users/mikem/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

export const progressKey = "arcade-opening-badges-v1:guest";

export async function checkOpenings(test, options = {}) {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0, watch: null } });
  const brave = "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe";
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch(existsSync(brave) ? { executablePath: brave } : { channel: "msedge" });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem("arcade-gambit-storage-notice-v1", "acknowledged");
      localStorage.setItem("neon-knights-music-v1", "off");
    });
    await page.goto(server.resolvedUrls.local[0] + "#openings");
    await page.locator(".opening-library").waitFor();
    await test(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await server.close();
  }
}
