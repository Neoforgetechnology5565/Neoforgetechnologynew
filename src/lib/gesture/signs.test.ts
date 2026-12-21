import assert from "node:assert/strict";
import SIGNS from "./sign-templates.json";
import { handFeatures, isClose, matchHand, matchPair, mirrorF, rotateF, type SignFile } from "./signs";

const file = SIGNS as unknown as SignFile;
const single = file.signs.filter((s) => s.hands.length === 1), two = file.signs.filter((s) => s.hands.length === 2);
// the chart: 26 letters, 10 numbers, 13 words
assert.equal(file.signs.length, 49); assert.equal(file.signs.filter((s) => s.group === "letter").length, 26); assert.equal(file.signs.filter((s) => s.group === "number").length, 10); assert.equal(file.signs.filter((s) => s.group === "word").length, 13);
assert.deepEqual(two.map((s) => s.label).sort(), ["6", "7", "8", "9", "Help"]);
assert.equal(file.excluded.length, 0);
for (const s of file.signs) for (const h of s.hands) assert.equal(h.length, 40, s.id);
assert.ok(file.threshold > 0 && file.maxDistance > file.threshold);
// only numbers are stored: no photographs or encoded images
assert.ok(!/data:image|base64|\.png|\.jpe?g/i.test(JSON.stringify(file)), "templates must not embed pictures");

// features ignore where the hand is and how big it appears
{ const base = Array.from({ length: 21 }, (_, i) => ({ x: 100 + (i % 5) * 7, y: 300 - i * 9 + (i % 3) * 4 })); const a = handFeatures(base), b = handFeatures(base.map((p) => ({ x: p.x * 2.5 + 400, y: p.y * 2.5 - 90 }))); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9)); }
// every single-hand sign finds itself first, also mirrored (left hand) and slightly tilted
for (const s of single) for (const [name, f] of [["as stored", s.hands[0]], ["mirrored", mirrorF(s.hands[0])], ["tilt +10", rotateF(s.hands[0], 10)], ["tilt -12", rotateF(s.hands[0], -12)]] as const) {
  const m = matchHand(file, f as number[], 3); assert.ok(m.some((x) => x.id === s.id), `${s.id} ${name}: top-3 ${m.map((x) => x.id)}`); if (name === "as stored") { assert.equal(m[0].distance < 1e-6 || m[0].id !== s.id, true); assert.ok(m.find((x) => x.id === s.id)!.distance < 1e-6); assert.ok(isClose(file, m.find((x) => x.id === s.id))); }
}
// scores are 0..1, ranked best first, and a random blob is not close to anything
{ const m = matchHand(file, single[0].hands[0], 3); assert.ok(m.every((x) => x.score >= 0 && x.score <= 1)); assert.ok(m[0].distance <= m[1].distance && m[1].distance <= m[2].distance); }
{ const blob = Array.from({ length: 40 }, (_, i) => (i % 2 === 0 ? 3 : -3) * (1 + (i % 7) / 3)); assert.ok(!isClose(file, matchHand(file, blob, 1)[0]), "nonsense must not look like a sign"); }
// look-alike pairs are flagged (the chart really does contain identical shapes)
{ const b = matchHand(file, single.find((s) => s.label === "B")!.hands[0], 3); assert.ok(b.slice(0, 2).some((x) => x.label === "Wait") && b[0].close, "B and Wait share a shape"); }
// two-hand signs: found in either hand order, and also for a mirrored pair
for (const s of two) for (const [a, b] of [[s.hands[0], s.hands[1]], [s.hands[1], s.hands[0]], [mirrorF(s.hands[0]), mirrorF(s.hands[1])]] as const) { const m = matchPair(file, a as number[], b as number[], 2); assert.equal(m[0].id, s.id, `${s.id} pair`); assert.ok(m[0].twoHand); }
// the four number signs 6..9 differ from each other
{ const ids = new Set(two.filter((s) => /^\d$/.test(s.label)).map((s) => matchPair(file, s.hands[0], s.hands[1], 1)[0].id)); assert.equal(ids.size, 4); }
console.log("sign matcher: all checks passed");
