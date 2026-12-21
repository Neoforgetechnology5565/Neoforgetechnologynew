// Dumps what the gesture demo detects on each bundled sample photo (for calibration). Usage: BASE=http://localhost:3011 node scripts/probe-gesture.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PW_PATH || "/opt/node-tools/node_modules/")("playwright");
const BASE = process.env.BASE || "http://localhost:3011";
const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
page.on("pageerror", (e) => console.log("PAGEERROR", e.message)); page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text()); });
await page.goto(BASE + "/ai-demos/ai-gesture-recognition-hand-tracking/app", { waitUntil: "load" });
await page.waitForSelector('[data-testid="model-loading"]', { state: "detached", timeout: 60000 }).catch(() => {});
console.log("model error?", await page.getByTestId("model-error").count());
await page.getByTestId("tab-image").click();
for (const id of ["fist", "thumb_up", "victory", "pointing_up", "woman_hands", "right_hands"]) {
  await page.getByTestId("sample-" + id).click();
  await page.waitForFunction(() => document.querySelector('[data-testid="ms"]')?.textContent !== "–", null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(600);
  const hands = await page.getByTestId("google-row").allInnerTexts();
  console.log("==", id, "hands:", await page.getByTestId("hand-count").innerText());
  for (const h of hands) console.log("   G:", h.replace(/\n+/g, " | ").slice(0, 160)); console.log("    rule:", (await page.getByTestId("gesture-name").allInnerTexts()).join(", "));
  const rows = await page.locator('[data-testid="measurements"] tbody tr').evaluateAll((trs) => trs.map((t) => t.dataset.finger + " r=" + t.querySelector('[data-k=ratio]').textContent + " a=" + t.querySelector('[data-k=angle]').textContent));
  console.log("    ", rows.join("  "));
  console.log("    ", (await page.locator('[data-testid="hand"] details p').allInnerTexts()).join(" // "));
}
await b.close();
