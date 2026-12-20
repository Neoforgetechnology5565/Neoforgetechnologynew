// Lukado inline profile on /about, in a real browser. Usage: BASE=http://localhost:3011 node scripts/test-lukado-profile.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PW_PATH || "/opt/node-tools/node_modules/")("playwright");
const BASE = process.env.BASE || "http://localhost:3011";
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log("  ✓ " + n); } catch (e) { fail++; console.log("  ✗ " + n + "\n     " + String(e.message).split("\n")[0]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const b = await chromium.launch(); const errors = [];
for (const [name, vp] of [["desktop", { width: 1400, height: 900 }], ["mobile", { width: 375, height: 800 }]]) {
  console.log(name);
  const page = await (await b.newContext({ viewport: vp })).newPage(); page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + "/about", { waitUntil: "load" });
  const toggle = page.getByTestId("profile-toggle"), body = page.getByTestId("profile-body");
  await t("one toggle only, on the designation line of the Lukado card", async () => { ok((await toggle.count()) === 1, "count"); ok(/Official designation: Technical Development Coordinator/.test(await toggle.innerText()), "text"); ok(await toggle.evaluate((e) => e.closest("article").innerText.includes("Lukado")), "card"); });
  await t("collapsed by default, aria-expanded=false", async () => { ok(!(await body.isVisible()), "visible"); ok((await toggle.getAttribute("aria-expanded")) === "false", "aria"); });
  await t("click opens the profile inline; no navigation", async () => { await toggle.click(); ok(await body.isVisible(), "not visible"); ok(page.url().endsWith("/about"), page.url()); ok((await toggle.getAttribute("aria-expanded")) === "true", "aria"); });
  await t("profile content: overview, expertise, learning heading + disclaimer, books, profiles", async () => { const x = await body.innerText(); for (const s of ["Olatunde Lukman", "Areas of expertise", "Continuous Learning & Technical Development", "not proof that Olatunde completed courses", "Visionary Path", "Amazon Germany", "Amazon United Kingdom", "Amazon Australia", "LinkedIn", "Crunchbase", "Technical responsibilities"]) ok(x.includes(s), "missing " + s); });
  await t("no education text anywhere on the page", async () => { const x = (await page.content()).toLowerCase(); for (const s of ["oye-ekiti", "political science", "political sci"]) ok(!x.includes(s), s); });
  await t("external links open in a new tab with noopener", async () => { const bad = await body.locator('a[href^="http"]').evaluateAll((as) => as.filter((a) => a.target !== "_blank" || !/noopener/.test(a.rel)).length); ok(bad === 0, bad + " bad"); ok((await body.locator("a").count()) > 60, "links"); });
  await t("keyboard: Enter on the focused toggle closes it", async () => { await toggle.focus(); await page.keyboard.press("Enter"); ok(!(await body.isVisible()), "still open"); });
  await t("no horizontal scroll when open", async () => { await toggle.click(); ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "overflow"); });
  await t("portrait image loads", async () => { const ok_ = await body.locator("img").first().evaluate((i) => i.complete && i.naturalWidth > 0); ok(ok_, "img"); });
}
await t("profile exists only on /about (no standalone page, not in nav)", async () => { const page = await (await b.newContext()).newPage(); for (const p of ["/lukado", "/team/lukado", "/profile", "/about/lukado"]) { const r = await page.goto(BASE + p); ok(r.status() === 404, p + " " + r.status()); } await page.goto(BASE + "/"); ok(!(await page.content()).includes("profile-toggle"), "home"); });
await t("JSON-LD Person + Book on /about, no ProfilePage", async () => { const page = await (await b.newContext()).newPage(); await page.goto(BASE + "/about"); const j = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent).join("\n")); ok(j.includes('"Person"') && j.includes("olatunde-lukman") && j.includes('"Book"'), "missing"); ok(!j.includes("ProfilePage"), "ProfilePage"); });
await t("no page errors", async () => ok(errors.length === 0, errors.join("|")));
await b.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
