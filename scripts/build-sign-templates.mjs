// Reads a folder of reference sign images (Alphabets/, Numbers/, Words/), runs the hand model on each and writes landmark templates
// (numbers only, no photos) to public/gesture/sign-templates.json.  Usage: BASE=http://localhost:3012 node scripts/build-sign-templates.mjs /path/to/References
import { createRequire } from "node:module";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
const req = createRequire(process.env.PW_PATH || "/opt/node-tools/node_modules/");
const { chromium } = req("playwright");
const BASE = process.env.BASE || "http://localhost:3012", ROOT = process.argv[2]; if (!ROOT) throw new Error("pass the References folder");
const GROUPS = { Alphabets: "letter", Numbers: "number", Words: "word" };
const files = []; for (const g of Object.keys(GROUPS)) for (const f of readdirSync(path.join(ROOT, g)).sort()) files.push({ group: GROUPS[g], label: path.parse(f).name, file: path.join(ROOT, g, f) });
const bundle = readFileSync(path.resolve("node_modules/@mediapipe/tasks-vision/vision_bundle.mjs"));
const b = await chromium.launch(); const page = await (await b.newContext()).newPage();
await page.route("**/__tool/vision_bundle.mjs", (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: bundle }));
await page.goto(BASE + "/robots.txt");
const raw = [];
await page.evaluate(async () => {
  const m = await import("/__tool/vision_bundle.mjs"); const fs = await m.FilesetResolver.forVisionTasks("/mediapipe/wasm");
  window.__lm = await m.GestureRecognizer.createFromOptions(fs, { baseOptions: { modelAssetPath: "/mediapipe/gesture_recognizer.task", delegate: "CPU" }, runningMode: "IMAGE", numHands: 2, minHandDetectionConfidence: 0.3, minHandPresenceConfidence: 0.3 });
});
for (const f of files) {
  const mime = /\.png$/i.test(f.file) ? "image/png" : "image/jpeg", url = `data:${mime};base64,${readFileSync(f.file).toString("base64")}`;
  const r = await page.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const res = window.__lm.recognize(im); return { w: im.naturalWidth, h: im.naturalHeight, hands: res.landmarks.map((l, i) => ({ pts: l.map((p) => [p.x, p.y, p.z]), score: res.handedness[i]?.[0]?.score ?? 0, side: res.handedness[i]?.[0]?.categoryName, google: res.gestures[i]?.[0]?.categoryName })) }; }, url);
  raw.push({ ...f, file: path.basename(f.file), ...r }); console.log(f.group.padEnd(6), f.label.padEnd(8), "hands:", r.hands.length, r.hands.map((h) => `${h.side} ${h.score.toFixed(2)} google=${h.google}`).join(" | "));
}
await b.close(); writeFileSync(process.env.OUT || "/tmp/sign-raw.json", JSON.stringify(raw));
