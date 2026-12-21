// Turns the raw hand-model output for the reference chart into compact templates and reports how well separated they are.
// Usage: tsx scripts/make-sign-templates.ts /path/to/sign-raw.json
import { readFileSync, writeFileSync } from "node:fs";
import { handFeatures, matchHand, matchPair, mirrorF, rotateF, type SignDef, type SignFile } from "../src/lib/gesture/signs";

type Raw = { group: "letter" | "number" | "word"; label: string; file: string; w: number; h: number; hands: { pts: number[][]; score: number; side: string }[] };
const raw: Raw[] = JSON.parse(readFileSync(process.argv[2], "utf8"));
const NOTES: Record<string, string> = { J: "In the full sign the hand traces a J; the chart shows a still pose, so only the shape is matched.", Z: "In the full sign the finger traces a Z; the chart shows a still pose, so only the shape is matched." };
const signs: SignDef[] = [], excluded: SignFile["excluded"] = [];
const px = (r: Raw, h: Raw["hands"][number]) => h.pts.map(([x, y]) => ({ x: x * r.w, y: y * r.h }));
for (const r of raw) {
  const id = (r.group === "letter" ? "letter-" : r.group === "number" ? "number-" : "word-") + r.label.toLowerCase();
  const hands = r.hands.filter((h) => h.score >= 0.7);
  if (hands.length === 0) { excluded.push({ label: r.label, reason: "The hand model did not find a hand in the reference image" }); continue; }
  if (hands.length === 1) signs.push({ id, label: r.label, group: r.group, hands: [handFeatures(px(r, hands[0])).map((v) => Math.round(v * 1000) / 1000)], ...(NOTES[r.label] ? { note: NOTES[r.label] } : {}) });
  else { const two = hands.slice(0, 2).sort((a, b) => Math.min(...a.pts.map((p) => p[0])) - Math.min(...b.pts.map((p) => p[0]))); signs.push({ id, label: r.label, group: r.group, hands: two.map((h) => handFeatures(px(r, h)).map((v) => Math.round(v * 1000) / 1000)), note: "Two-handed in the chart: both hands are matched." }); }
}
const file: SignFile = { version: 1, source: "Reference chart supplied by the site owner (letters A-Z, numbers 0-9 and 13 word signs). Only landmark numbers are stored here, not the photographs.", threshold: 0, maxDistance: 0, signs, excluded };
// How far apart are different signs? (single-hand templates against each other, with the same tilt and mirror tolerance used at run time)
const single = signs.filter((s) => s.hands.length === 1), nn: number[] = [], conf: string[] = [];
for (const s of single) { const m = matchHand(file, s.hands[0], 3).filter((x) => x.id !== s.id); nn.push(m[0].distance); if (m[0].distance < 0.12) conf.push(`${s.label}~${m[0].label} (${m[0].distance.toFixed(3)})`); }
nn.sort((a, b) => a - b); const med = nn[Math.floor(nn.length / 2)];
console.log("signs:", signs.length, "single:", single.length, "two-hand:", signs.length - single.length, "excluded:", excluded.map((e) => e.label).join(",") || "none");
console.log("nearest-other-sign distance: min", nn[0].toFixed(3), "median", med.toFixed(3), "max", nn[nn.length - 1].toFixed(3));
console.log("near-identical pairs (<0.12):", conf.join("  "));
// Stress test: perturbed copies of each reference (tilt, mirror, per-landmark noise). This only shows the matcher copes with small changes to the same picture; it is not accuracy on real people.
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32), gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
const stress = (sigma: number, tilt: number) => { let top1 = 0, top3 = 0, n = 0; const dists: number[] = []; for (const s of single) for (let k = 0; k < 20; k++) { let f = s.hands[0]; if (rnd() < 0.5) f = mirrorF(f); f = rotateF(f, (rnd() * 2 - 1) * tilt).map((v) => v + gauss() * sigma); const m = matchHand(file, f, 3); n++; if (m[0].id === s.id) top1++; if (m.some((x) => x.id === s.id)) top3++; dists.push(m.find((x) => x.id === s.id)?.distance ?? m[0].distance); } dists.sort((a, b) => a - b); return { top1: top1 / n, top3: top3 / n, p95: dists[Math.floor(dists.length * 0.95)] }; };
for (const [sg, t] of [[0.02, 6], [0.04, 10], [0.06, 14], [0.08, 16]] as const) { const r = stress(sg, t); console.log(`stress noise ${sg} tilt ±${t}°: top-1 ${(r.top1 * 100).toFixed(0)}%  top-3 ${(r.top3 * 100).toFixed(0)}%  95th-percentile own-distance ${r.p95.toFixed(3)}`); }
// A real hand will differ from the single chart photo by more than perturbed copies of the photo do, so "close" is generous: about 1.2x the typical gap between two different signs.
// These two numbers are NOT calibrated on real signers (none were available); the ranked list is the real output.
file.threshold = Math.round(med * 1.2 * 1000) / 1000; file.maxDistance = Math.round(med * 3 * 1000) / 1000;
console.log("threshold", file.threshold, "maxDistance", file.maxDistance);
// Two-hand templates must find themselves too
for (const s of signs.filter((x) => x.hands.length === 2)) { const m = matchPair(file, s.hands[1], s.hands[0], 2); console.log("pair", s.label, "->", m.map((x) => `${x.label} ${x.distance.toFixed(3)}`).join(", ")); }
writeFileSync("src/lib/gesture/sign-templates.json", JSON.stringify(file));
console.log("written", JSON.stringify(file).length, "bytes");
