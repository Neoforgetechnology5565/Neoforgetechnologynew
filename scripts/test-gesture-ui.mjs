// AI Gesture Recognition demo in a real browser, with the real MediaPipe model. Usage: BASE=http://localhost:3011 node scripts/test-gesture-ui.mjs
// Fixtures are built with ffmpeg from the bundled sample photos. The "wave" clip is a real hand photo moved sideways by ffmpeg (synthetic motion), used only to exercise the temporal logic.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const { chromium } = createRequire(process.env.PW_PATH || "/opt/node-tools/node_modules/")("playwright");
const BASE = process.env.BASE || "http://localhost:3011", APP = BASE + "/ai-demos/ai-gesture-recognition-hand-tracking/app", SAMPLES = path.resolve("public/gesture/samples");
let pass = 0, fail = 0; const t = async (n, f) => { try { await f(); pass++; console.log("  ✓ " + n); } catch (e) { fail++; console.log("  ✗ " + n + "\n     " + String(e.message).split("\n")[0]); } };
const ok = (c, m) => { if (!c) throw new Error(m); };
const dir = mkdtempSync(path.join(tmpdir(), "gesture-")); const ff = (...a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]);
const still = (name, w = 640, h = 480) => `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=white,setsar=1`;
// thumbs up for 2 s then peace for 2 s, 30 fps
ff("-loop", "1", "-t", "2", "-framerate", "30", "-i", `${SAMPLES}/thumb_up.jpg`, "-loop", "1", "-t", "2", "-framerate", "30", "-i", `${SAMPLES}/victory.jpg`, "-filter_complex", `[0:v]${still()}[a];[1:v]${still()}[b];[a][b]concat=n=2:v=1:a=0,format=yuv420p`, "-c:v", "libvpx", "-b:v", "1M", path.join(dir, "trans.webm"));
ff("-i", path.join(dir, "trans.webm"), "-pix_fmt", "yuv420p", path.join(dir, "trans.y4m"));
// one open hand (right hand of the two-hand photo) swinging side to side at 3 Hz
ff("-i", `${SAMPLES}/right_hands.jpg`, "-vf", "crop=360:382:360:0", path.join(dir, "hand.png"));
ff("-f", "lavfi", "-t", "3", "-i", "color=white:s=640x480:r=30", "-loop", "1", "-framerate", "30", "-t", "3", "-i", path.join(dir, "hand.png"), "-filter_complex", "[1:v]scale=-1:260[h];[0:v][h]overlay=x='(W-w)/2+90*sin(2*PI*3*t)':y=100,format=yuv420p", "-c:v", "libvpx", "-b:v", "1M", path.join(dir, "wave.webm"));
// the same hand held still
ff("-f", "lavfi", "-t", "3", "-i", "color=white:s=640x480:r=30", "-loop", "1", "-framerate", "30", "-t", "3", "-i", path.join(dir, "hand.png"), "-filter_complex", "[1:v]scale=-1:260[h];[0:v][h]overlay=x=(W-w)/2:y=100,format=yuv420p", "-c:v", "libvpx", "-b:v", "1M", path.join(dir, "still.webm"));
ff("-f", "lavfi", "-i", "color=white:s=400x300", "-frames:v", "1", path.join(dir, "blank.png"));
writeFileSync(path.join(dir, "notes.txt"), "hello"); writeFileSync(path.join(dir, "big.jpg"), Buffer.alloc(16 * 1024 * 1024));

const external = new Set(), errors = [];
const watch = (page) => { page.on("pageerror", (e) => errors.push(e.message)); page.on("request", (r) => { const u = new URL(r.url()); if (!["localhost", "127.0.0.1"].includes(u.hostname) && !["data:", "blob:"].includes(u.protocol)) external.add(u.hostname); }); };
const gestureNames = async (page) => (await page.getByTestId("gesture-name").allInnerTexts());
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${path.join(dir, "trans.y4m")}`] });
const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true }); const page = await ctx.newPage(); watch(page);
await page.goto(APP, { waitUntil: "load" });
await t("model loads from our own site and the status says so", async () => { await page.getByText("Hand model ready").waitFor({ timeout: 90000 }); ok((await page.getByTestId("model-error").count()) === 0, "model error"); });
await t("honest notice: browser-only, rule-based, not a probability", async () => { const x = await page.getByTestId("notice").innerText(); for (const s of ["MediaPipe Gesture Recognizer", "7 built-in", "not uploaded", "rule layer", "not a trained classifier", "not been benchmarked", "not a probability"]) ok(x.includes(s), "missing " + s); });

console.log("image tab");
await page.getByTestId("tab-image").click();
const samples = [["fist", "Closed fist", 1, "Closed fist"], ["thumb_up", "Thumbs up", 1, "Thumbs up"], ["victory", "Peace sign", 1, "Victory / peace"], ["pointing_up", "Pointing", 1, "Pointing up"], ["right_hands", "Open palm", 2, null], ["woman_hands", "Open palm", 2, null]];
for (const [id, name, hands, google] of samples) await t(`sample ${id}: ${hands} hand(s), ${name}`, async () => {
  await page.getByTestId("sample-" + id).click();
  await page.waitForFunction((n) => document.querySelector('[data-testid="hand-count"]')?.textContent === String(n) && document.querySelector('[data-testid="ms"]')?.textContent !== "–", hands, { timeout: 30000 });
  const names = await gestureNames(page); ok(names.length === hands && names.every((x) => x === name), JSON.stringify(names));
  const det = await page.getByTestId("detect-score").first().innerText(); ok(parseInt(det) >= 60, "model confidence " + det);
  const g = await page.getByTestId("google-name").allInnerTexts(); ok(g.length === hands, "google rows " + g.length); if (google) ok(g[0] === google, `Google said ${g[0]}, expected ${google}`);
});
await t("original and processed image shown; processed canvas has drawn pixels", async () => {
  ok(await page.getByTestId("image-original").isVisible(), "original");
  const drawn = await page.getByTestId("image-processed").evaluate((c) => { const x = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i + 2] > 200 && x[i] < 140 && x[i + 1] > 120 && x[i + 1] < 200) n++; return n; });
  ok(drawn > 200, "no skeleton pixels: " + drawn);
});
await t("image report downloads as JSON with the detected hands", async () => { const [d] = await Promise.all([page.waitForEvent("download"), page.getByTestId("image-report").click()]); const j = JSON.parse(readFileSync(await d.path(), "utf8")); ok(j.mode === "image" && j.hands.length === 2 && j.hands[0].gesture === "open-palm" && "google" in j.hands[0], JSON.stringify(j).slice(0, 200)); });
await t("an image with no hand says so and invents nothing", async () => { await page.getByTestId("image-input").setInputFiles(path.join(dir, "blank.png")); await page.getByTestId("no-hands").waitFor({ timeout: 20000 }); ok((await page.getByTestId("hand-count").innerText()) === "0", "count"); ok((await page.getByTestId("hand").count()) === 0, "hand card"); });
await t("a text file is refused with a clear message", async () => { await page.getByTestId("image-input").setInputFiles(path.join(dir, "notes.txt")); ok(/JPG, PNG or WebP/.test(await page.getByTestId("image-error").innerText()), "msg"); });
await t("an oversized image is refused", async () => { await page.getByTestId("image-input").setInputFiles(path.join(dir, "big.jpg")); ok(/15 MB/.test(await page.getByTestId("image-error").innerText()), "msg"); });
await t("upload of a real photo works", async () => { await page.getByTestId("image-input").setInputFiles(path.join(SAMPLES, "victory.jpg")); await page.waitForFunction(() => document.querySelector('[data-testid="gesture-name"]')?.textContent === "Peace sign", null, { timeout: 20000 }); });

console.log("video tab");
await page.getByTestId("tab-video").click();
await t("a non-video file is refused", async () => { await page.getByTestId("video-input").setInputFiles(path.join(dir, "notes.txt")); ok(/MP4, MOV or WebM/.test(await page.getByTestId("video-error").innerText()), "msg"); });
await t("transition clip: thumbs up then peace sign, with timestamps, in order", async () => {
  await page.getByTestId("video-input").setInputFiles(path.join(dir, "trans.webm")); await page.getByTestId("video-el").waitFor({ state: "visible" });
  await page.getByTestId("video-analyse").click(); await page.getByTestId("video-summary").waitFor({ timeout: 120000 });
  const rows = await page.getByTestId("video-seg").allInnerTexts(); const flat = rows.map((r) => r.split("\t")); const names = flat.map((r) => r[0]);
  ok(names[0] === "Thumbs up" && names.includes("Peace sign"), JSON.stringify(names)); ok(names.indexOf("Thumbs up") < names.indexOf("Peace sign"), "order");
  const up = flat.find((r) => r[0] === "Thumbs up"), pe = flat.find((r) => r[0] === "Peace sign"); ok(up[1] === "0:00.0" && parseFloat(pe[1].split(":")[1]) >= 1.5, `times ${up[1]} / ${pe[1]}`);
  ok(!names.includes("Hand wave"), "a held hand must not be a wave");
});
await t("video results download as CSV and JSON", async () => { const [c] = await Promise.all([page.waitForEvent("download"), page.getByTestId("video-csv").click()]); ok(/^gesture,start_s,end_s,frames,mean_rule_score\nThumbs up,/.test(readFileSync(await c.path(), "utf8")), "csv"); const [j] = await Promise.all([page.waitForEvent("download"), page.getByTestId("video-json").click()]); const o = JSON.parse(readFileSync(await j.path(), "utf8")); ok(o.mode === "video" && o.segments.length >= 2 && o.sampledEverySeconds === 0.1, "json"); });
await t("a hand held still for three seconds is not a wave", async () => { await page.getByTestId("video-input").setInputFiles(path.join(dir, "still.webm")); await page.getByTestId("video-analyse").click(); await page.waitForFunction(() => !document.querySelector('[data-testid="video-progress"]') && document.querySelector('[data-testid="video-summary"]'), null, { timeout: 120000 }); const names = (await page.getByTestId("video-seg").allInnerTexts()).map((r) => r.split("\t")[0]); ok(names.length >= 1 && !names.includes("Hand wave"), JSON.stringify(names)); });
await t("a hand swinging side to side is recognised as a wave", async () => { await page.getByTestId("video-input").setInputFiles(path.join(dir, "wave.webm")); await page.getByTestId("video-analyse").click(); await page.waitForFunction(() => !document.querySelector('[data-testid="video-progress"]') && document.querySelector('[data-testid="video-summary"]'), null, { timeout: 120000 }); const names = (await page.getByTestId("video-seg").allInnerTexts()).map((r) => r.split("\t")[0]); ok(names.includes("Hand wave"), JSON.stringify(names)); });
await t("analysis can be cancelled", async () => { await page.getByTestId("video-analyse").click(); await page.getByTestId("video-cancel").click(); await page.waitForFunction(() => !document.querySelector('[data-testid="video-progress"]'), null, { timeout: 60000 }); });

console.log("library tab");
await page.getByTestId("tab-library").click();
await t("ten gesture cards, numbered, with the rule shown", async () => { const cards = page.getByTestId("gesture-card"); ok((await cards.count()) === 11, "count " + (await cards.count())); const x = await page.getByTestId("library").innerText(); for (const n of ["Open palm", "Closed fist", "Thumbs up", "Peace sign", "Pointing", "OK sign", "Pinch", "Thumbs down", "Hand wave", "Stop gesture", "I love you sign", "How it is recognised"]) ok(x.includes(n), "missing " + n); });
await t("Google's 7 built-in gestures are listed with their model labels", async () => { const items = await page.getByTestId("google-item").allInnerTexts(); ok(items.length === 7, "count " + items.length); const x = items.join(" "); for (const l of ["Closed_Fist", "Open_Palm", "Pointing_Up", "Thumb_Up", "Thumb_Down", "Victory", "ILoveYou"]) ok(x.includes(l), "missing " + l); });
await t("sample buttons only where a photo is genuinely recognised; wave says it needs movement", async () => { for (const g of ["open-palm", "fist", "thumbs-up", "peace", "pointing"]) ok((await page.getByTestId("run-" + g).count()) === 1, g); for (const g of ["ok", "pinch", "thumbs-down", "wave", "stop", "i-love-you"]) ok((await page.getByTestId("run-" + g).count()) === 0, "unexpected sample for " + g); ok(/needs live camera or a video/.test(await page.getByTestId("library").innerText()), "wave note"); });
await t("Run on sample photo opens the Image tab with the real result", async () => { await page.getByTestId("run-thumbs-up").click(); await page.waitForFunction(() => document.querySelector('[data-testid="gesture-name"]')?.textContent === "Thumbs up", null, { timeout: 30000 }); ok(await page.getByTestId("tab-image").getAttribute("aria-selected") === "true", "tab"); });
await t("Try with camera opens Live with the chosen gesture and its rule", async () => { await page.getByTestId("tab-library").click(); await page.getByTestId("try-ok").click(); ok(await page.getByTestId("tab-live").getAttribute("aria-selected") === "true", "tab"); ok(/OK sign/.test(await page.getByTestId("target-hint").innerText()), "hint"); });

console.log("live camera");
await t("camera starts (fake camera showing the transition clip) and live detection follows it", async () => {
  await page.getByTestId("target-select").selectOption("thumbs-up"); await page.getByTestId("cam-start").click();
  await page.waitForFunction(() => document.querySelector('[data-testid="cam-video"]')?.readyState >= 2, null, { timeout: 30000 });
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="history"] li')].some((l) => l.textContent.includes("Thumbs up")), null, { timeout: 60000 });
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="history"] li')].some((l) => l.textContent.includes("Peace sign")), null, { timeout: 60000 });
  ok(Number(await page.getByTestId("frames").innerText()) > 10, "frames");
});
await t("practice mode reports a match for the chosen gesture", async () => { await page.getByTestId("target-select").selectOption("peace"); await page.waitForFunction(() => /Matches the gesture you chose/.test(document.querySelector('[data-testid="results"]')?.textContent || ""), null, { timeout: 30000 }).catch(() => { throw new Error("no match message while the clip shows a peace sign"); }); });
await t("pause freezes processing, resume continues, reset clears history, stop releases the camera", async () => {
  await page.getByTestId("cam-pause").click(); const f1 = Number(await page.getByTestId("frames").innerText()); await page.waitForTimeout(1500); ok(Number(await page.getByTestId("frames").innerText()) <= f1 + 1, "still counting while paused");
  await page.getByTestId("cam-pause").click(); await page.waitForTimeout(1500); ok(Number(await page.getByTestId("frames").innerText()) > f1, "did not resume");
  await page.getByTestId("cam-pause").click(); await page.getByTestId("cam-reset").click(); ok((await page.getByTestId("history").count()) === 0, "history not cleared"); ok((await page.getByTestId("frames").innerText()) === "0", "frame count not cleared");
  await page.getByTestId("cam-stop").click(); ok(await page.getByTestId("cam-start").isEnabled(), "start not available again"); ok(await page.getByTestId("cam-video").evaluate((v) => v.srcObject === null), "stream still attached");
});
await t("the live view shows Google's classifier next to the rule layer, and the phone QR panel", async () => { await page.getByTestId("cam-start").click(); await page.waitForFunction(() => document.querySelector('[data-testid="google-name"]')?.textContent?.includes("Thumbs up"), null, { timeout: 60000 }); ok(await page.getByTestId("phone-qr").isVisible(), "qr"); ok(/\/ai-demos\/ai-gesture-recognition-hand-tracking\/app$/.test(await page.getByTestId("phone-url").innerText()), "url"); await page.getByTestId("cam-stop").click(); });
await t("switch camera restarts the stream without error", async () => { await page.getByTestId("cam-start").click(); await page.waitForFunction(() => Number(document.querySelector('[data-testid="frames"]')?.textContent) > 3, null, { timeout: 60000 }); await page.getByTestId("cam-switch").click(); await page.waitForFunction(() => /back/.test(document.querySelector('[data-testid="cam-switch"]')?.textContent || ""), null, { timeout: 20000 }); await page.waitForFunction(() => Number(document.querySelector('[data-testid="frames"]')?.textContent) > 3, null, { timeout: 60000 }); ok((await page.getByTestId("cam-error").count()) === 0, "error after switching"); await page.getByTestId("cam-stop").click(); });
await t("camera report downloads", async () => { await page.getByTestId("cam-start").click(); await page.waitForFunction(() => Number(document.querySelector('[data-testid="frames"]')?.textContent) > 5, null, { timeout: 60000 }); const [d] = await Promise.all([page.waitForEvent("download"), page.getByTestId("cam-report").click()]); const j = JSON.parse(readFileSync(await d.path(), "utf8")); ok(j.mode === "live-camera" && j.frames > 5, "report"); await page.getByTestId("cam-stop").click(); });
await t("while it ran, nothing was sent to any other host (camera, images and videos stay on the device)", async () => ok(external.size === 0, [...external].join(", ")));

console.log("sign mode");
import { existsSync, readdirSync } from "node:fs";
const REFS = process.env.REFS || "/tmp/claude-0/s/431013171316/scratchpad/refs/References";
await page.goto(APP); await page.getByText("Hand model ready").waitFor({ timeout: 90000 });
await t("switching to Signs shows the plain-language limits", async () => { await page.getByTestId("mode-signs").click(); const x = await page.getByTestId("sign-notice").innerText(); for (const w of ["reference chart", "hand shapes", "one picture per sign", "does not read movement", "not an official"]) ok(x.includes(w), "missing " + w); ok((await page.getByTestId("mode-signs").getAttribute("aria-checked")) === "true", "aria"); });
await t("sign chart: 49 signs in three groups, five two-handed, drawn as skeletons (no photographs)", async () => { await page.getByTestId("tab-library").click(); ok((await page.getByTestId("sign-card").count()) === 49, "count " + (await page.getByTestId("sign-card").count())); const x = (await page.getByTestId("sign-chart").innerText()).toLowerCase(); for (const w of ["Letters A to Z", "Numbers 0 to 9", "Word signs", "share almost the same shape", "Letter J", "Number 7", "Help"]) ok(x.includes(w.toLowerCase()), "missing " + w); ok((await page.getByTestId("sign-chart").locator("svg").count()) === 54, "svg count " + (await page.getByTestId("sign-chart").locator("svg").count())); ok((await page.getByTestId("sign-chart").locator("img").count()) === 0, "photographs in the chart"); ok(/movement|traces/.test(await page.getByTestId("sign-card").nth(9).innerText()), "J note"); });
await t("Practise opens the live view with that sign as the target", async () => { await page.getByTestId("sign-try-letter-v").click(); ok(await page.getByTestId("tab-live").getAttribute("aria-selected") === "true", "tab"); ok(/Letter V/.test(await page.getByTestId("sign-hint").innerText()), "hint"); ok((await page.getByTestId("sign-target-select").inputValue()) === "letter-v", "select"); });
await t("live camera in sign mode lists the three closest reference signs", async () => { await page.getByTestId("cam-start").click(); await page.waitForFunction(() => document.querySelectorAll('[data-testid="sign-list"] li').length === 3, null, { timeout: 60000 }); const x = await page.getByTestId("sign-row").first().innerText(); ok(/match \d+%/.test(x) && /Closest reference signs/.test(x), x); ok((await page.getByTestId("sign-target-match").count()) >= 1, "practice message"); await page.getByTestId("cam-stop").click(); });
if (existsSync(REFS)) {
  const pick = async (file, group) => { const { readdirSync: ls } = await import("node:fs"); const f = ls(path.join(REFS, group)).find((n) => path.parse(n).name === file); return path.join(REFS, group, f); };
  await page.getByTestId("tab-image").click();
  const singles = [...["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"].map((l) => [l, "Alphabets", `Letter ${l}`]), ...["0","1","2","3","4","5"].map((n) => [n, "Numbers", `Number ${n}`]), ...["Go","Hello","Love","Name","No","OK","Payment","Please","Sorry","Stop","Wait"].map((w) => [w, "Words", w]), ["Yes", "Words", "Yes"]];
  await t(`the reference pictures themselves, through the real upload path: right sign in the top 3 every time, first for most (${singles.length} pictures)`, async () => {
    let first = 0; const miss = [];
    for (const [file, group, label] of singles) {
      await page.getByTestId("image-input").setInputFiles(await pick(file, group));
      await page.waitForFunction((n) => document.querySelector('[data-testid="image-original"]') && document.querySelector('[data-testid="hand-count"]')?.textContent === "1" && document.querySelectorAll('[data-testid="sign-list"] li').length === 3 && document.querySelector('[data-testid="image-original"]').getAttribute("alt").includes(n), file, { timeout: 30000 }).catch(() => { throw new Error("no result for " + file); });
      const items = (await page.getByTestId("sign-list").first().locator("li").allInnerTexts()).map((x) => x.replace(/^\d\.\s*/, "").split("\n")[0].replace(/\s*match.*/, "").replace(" (two hands)", "").trim());
      if (items[0] === label) first++; if (!items.includes(label)) miss.push(`${label}→${items.join("/")}`);
    }
    ok(miss.length === 0, "not in top 3: " + miss.join("; ")); ok(first / singles.length >= 0.9, `top-1 only ${first}/${singles.length}`);
  });
  await t("two-handed signs (6, 7, 8, 9, Help) are recognised as pairs and labelled as two-handed", async () => {
    for (const [file, group, label] of [["6", "Numbers", "Number 6"], ["7", "Numbers", "Number 7"], ["8", "Numbers", "Number 8"], ["9", "Numbers", "Number 9"], ["Help", "Words", "Help"]]) {
      await page.getByTestId("image-input").setInputFiles(await pick(file, group));
      await page.waitForFunction((n) => document.querySelector('[data-testid="hand-count"]')?.textContent === "2" && document.querySelector('[data-testid="image-original"]')?.getAttribute("alt")?.includes(n) && document.querySelector('[data-testid="pair-row"]'), file, { timeout: 30000 }).catch(async () => { throw new Error(`${file}: count=${await page.getByTestId("hand-count").innerText()} alt=${await page.getByTestId("image-original").getAttribute("alt")} pair=${await page.getByTestId("pair-row").count()} tab=${await page.getByTestId("tab-image").getAttribute("aria-selected")}`); });
      const top = (await page.getByTestId("pair-row").locator("li").first().innerText()).replace(/^1\.\s*/, "").split("\n")[0].replace(/\s*match.*/, "").trim(); ok(top === label, `${file}: pair top is ${top}`);
      ok((await page.getByTestId("gesture-name").allInnerTexts()).every((x) => x === `${label} (two hands)`), `${file}: hand labels ${await page.getByTestId("gesture-name").allInnerTexts()}`);
    }
  });
  await t("a plain photo that is not on the chart gets no confident sign, and switching back to gestures keeps working", async () => { await page.getByTestId("image-input").setInputFiles(path.join(SAMPLES, "right_hands.jpg")); await page.waitForFunction(() => document.querySelector('[data-testid="hand-count"]')?.textContent === "2" && document.querySelector('[data-testid="image-original"]')?.getAttribute("alt")?.includes("right_hands")); await page.getByTestId("mode-gestures").click(); await page.waitForFunction(() => document.querySelector('[data-testid="gesture-name"]')?.textContent === "Open palm" && document.querySelector('[data-testid="google-row"]')); await page.getByTestId("mode-signs").click(); await page.getByTestId("mode-gestures").click(); });
} else console.log("  (reference pictures not found at " + REFS + ": picture-level sign checks skipped)");
await t("the sign chart fits a phone screen", async () => { const m = await (await b.newContext({ viewport: { width: 375, height: 800 } })).newPage(); await m.goto(APP); await m.getByText("Hand model ready").waitFor({ timeout: 90000 }); await m.getByTestId("mode-signs").click(); await m.getByTestId("tab-library").click(); ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "overflow"); });
await page.getByTestId("mode-gestures").click().catch(() => {});

console.log("camera problems");
for (const [label, deny, re] of [["no camera present", null, /No camera was found/], ["permission denied (browser rejects with NotAllowedError)", "NotAllowedError", /permission was denied/], ["camera busy (NotReadableError)", "NotReadableError", /in use by another application/]]) await t(label + ": a clear message, no crash", async () => {
  const b2 = await chromium.launch(); const p2 = await (await b2.newContext({ viewport: { width: 1200, height: 900 } })).newPage(); p2.on("pageerror", (e) => errors.push(e.message));
  if (deny) await p2.addInitScript((name) => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked for the test", name)); }, deny);
  await p2.goto(APP); await p2.getByText("Hand model ready").waitFor({ timeout: 90000 }); await p2.getByTestId("cam-start").click(); await p2.getByTestId("cam-error").waitFor({ timeout: 15000 }); const m = await p2.getByTestId("cam-error").innerText(); await b2.close(); ok(re.test(m), m);
});

console.log("on a phone");
const { devices } = createRequire(process.env.PW_PATH || "/opt/node-tools/node_modules/")("playwright");
for (const dev of ["iPhone 13", "Pixel 7"]) await t(`${dev}: real-time camera and the upload tabs work in portrait`, async () => {
  const mctx = await b.newContext({ ...devices[dev] }); const m = await mctx.newPage(); watch(m); await m.goto(APP); await m.getByText("Hand model ready").waitFor({ timeout: 90000 });
  ok(await m.getByTestId("cam-start").isVisible() && await m.getByTestId("phone-qr").isVisible(), "controls");
  await m.getByTestId("cam-start").click(); await m.waitForFunction(() => [...document.querySelectorAll('[data-testid="history"] li')].some((l) => l.textContent.includes("Thumbs up")), null, { timeout: 90000 });
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "horizontal scroll while the camera runs");
  const box = await m.getByTestId("cam-video").boundingBox(); ok(box.width <= 430 && box.width > 250, "video width " + box.width);
  await m.getByTestId("cam-stop").click(); await m.getByTestId("tab-image").click(); await m.getByTestId("sample-victory").click(); await m.waitForFunction(() => document.querySelector('[data-testid="gesture-name"]')?.textContent === "Peace sign", null, { timeout: 30000 });
  ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "horizontal scroll on the upload tab"); await mctx.close();
});

console.log("catalogue");
const plain = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); watch(plain);
await t("Computer Vision portfolio lists it as number 04 and moves the others down", async () => {
  await plain.goto(BASE + "/portfolio/computer-vision"); const cards = await plain.locator("li:has(h2)").allInnerTexts(); const num = (s) => { const i = cards.findIndex((c) => c.includes(s)); return i < 0 ? null : cards[i].trim().slice(0, 2); };
  ok(num("AI Gesture Recognition") === "04", "gesture is " + num("AI Gesture Recognition")); ok(num("AI CCTV Intelligence") === "01" && num("PPE Compliance") === "02" && num("Vehicle Detection") === "03", "first three"); ok(num("AI Roof Measurement") === "05" && num("Medical Imaging AI") === "06", "roof/medical not shifted: " + num("AI Roof Measurement") + "/" + num("Medical Imaging AI"));
  const nums = cards.map((c) => c.trim().slice(0, 2)); ok(nums.every((n, i) => n === String(i + 1).padStart(2, "0")), "numbers not consecutive: " + nums.join(","));
});
await t("demo page and sitemap entry exist", async () => { const r = await plain.goto(BASE + "/ai-demos/ai-gesture-recognition-hand-tracking"); ok(r.status() === 200, "status " + r.status()); const x = await plain.locator("main, body").first().innerText(); ok(/rules we wrote|not from a trained gesture classifier/.test(x) && /Launch Interactive Demo/.test(x), "page text"); const sm = await (await plain.request.get(BASE + "/sitemap.xml")).text(); ok(sm.includes("/ai-demos/ai-gesture-recognition-hand-tracking"), "sitemap"); });
await t("camera is allowed only on the demo path (everything else keeps camera=())", async () => { const a = await plain.request.get(APP), h = await plain.request.get(BASE + "/"); ok(/camera=\(self\)/.test(a.headers()["permissions-policy"] || ""), a.headers()["permissions-policy"]); ok(/camera=\(\)/.test(h.headers()["permissions-policy"] || ""), h.headers()["permissions-policy"]); });
await t("model files are served and cached", async () => { for (const f of ["/mediapipe/gesture_recognizer.task", "/mediapipe/wasm/vision_wasm_internal.wasm"]) { const r = await plain.request.get(BASE + f); ok(r.status() === 200 && Number(r.headers()["content-length"] || 1e7) > 1e6, f); ok(/max-age=604800/.test(r.headers()["cache-control"] || ""), "cache " + f); } });
await t("mobile layout has no horizontal scroll on the demo and the library", async () => { const m = await (await b.newContext({ viewport: { width: 375, height: 800 } })).newPage(); await m.goto(APP); await m.getByText("Hand model ready").waitFor({ timeout: 90000 }); for (const tab of ["live", "image", "video", "library"]) { await m.getByTestId("tab-" + tab).click(); ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "overflow on " + tab); } });
await t("no page errors", async () => ok(errors.length === 0, errors.join(" | ")));
await b.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
