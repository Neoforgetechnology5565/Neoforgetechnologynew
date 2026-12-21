import assert from "node:assert/strict";
import { analyzeHand, classifyStatic, directionOf, GESTURES, WaveDetector, type GestureId, type Pt } from "./classify";

/** Synthetic upright hand in "hand sizes" (wrist to middle knuckle = 1); y grows downwards as in an image. */
type F = "ext" | "curl" | "bent";
interface Spec { index: F; middle: F; ring: F; pinky: F; thumb: "tucked" | "out" | "up" | "down" | "touch"; splay?: number; rot?: number; mirror?: boolean }
const rotate = (p: Pt, deg: number): Pt => { const r = (deg * Math.PI) / 180; return { x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r) }; };
const add = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + b.x * k, y: a.y + b.y * k });
function hand(s: Spec): Pt[] {
  const mcp: Pt[] = [{ x: -0.3, y: -0.95 }, { x: 0, y: -1 }, { x: 0.28, y: -0.95 }, { x: 0.52, y: -0.82 }];
  const sp = s.splay ?? 8, dirs = [-1.5, -0.5, 0.5, 1.5].map((k) => rotate({ x: 0, y: -1 }, k * sp));
  const kinds = [s.index, s.middle, s.ring, s.pinky];
  const p: Pt[] = new Array(21);
  p[0] = { x: 0, y: 0 }; p[1] = { x: -0.3, y: -0.2 }; p[2] = { x: -0.55, y: -0.45 };
  kinds.forEach((k, i) => {
    const m = mcp[i], d = dirs[i], base = 5 + 4 * i; p[base] = m;
    if (k === "ext") { p[base + 1] = add(m, d, 0.4); p[base + 2] = add(p[base + 1], d, 0.25); p[base + 3] = add(p[base + 2], d, 0.22); }
    else if (k === "curl") { p[base + 1] = add(m, d, 0.25); p[base + 2] = add(p[base + 1], d, -0.1); p[base + 3] = add(p[base + 2], d, -0.12); }
    else { p[base + 1] = add(m, d, 0.35); p[base + 2] = add(p[base + 1], rotate(d, 55), 0.25); p[base + 3] = add(p[base + 2], rotate(d, 110), 0.2); }
  });
  const thumbDir = { out: { x: -0.8, y: -0.6 }, up: { x: -0.6, y: -0.8 }, down: { x: -0.6, y: 0.8 }, tucked: { x: 0.4, y: -0.2 }, touch: { x: 0, y: 0 } }[s.thumb];
  if (s.thumb === "touch") { p[4] = add(p[8], { x: 0.04, y: 0.05 }); p[3] = add(p[2], { x: p[4].x - p[2].x, y: p[4].y - p[2].y }, 0.6); }
  else if (s.thumb === "tucked") { p[3] = { x: -0.42, y: -0.5 }; p[4] = s.index === "curl" ? add(p[8], { x: 0.0, y: 0.1 }) : { x: -0.2, y: -0.55 }; }
  else { p[3] = add(p[2], thumbDir, 0.45); p[4] = add(p[3], thumbDir, 0.45); }
  let out = p.map((q) => rotate(q, s.rot ?? 0));
  if (s.mirror) out = out.map((q) => ({ x: -q.x, y: q.y }));
  return out.map((q) => ({ x: 300 + q.x * 100, y: 400 + q.y * 100 }));
}
const A = (o: Partial<Spec> & Pick<Spec, "thumb">): Spec => ({ index: "ext", middle: "ext", ring: "ext", pinky: "ext", ...o });
const want = (s: Spec, g: GestureId | null, label: string) => { const r = classifyStatic(hand(s)); assert.equal(r.gesture, g, `${label}: got ${r.gesture} (${r.reason}) fingers ${JSON.stringify(Object.fromEntries(Object.entries(r.analysis.fingers).map(([k, v]) => [k, v.state + ":" + v.ratio.toFixed(2) + "/" + Math.round(v.angle)])))}`); return r; };

// the builder produces the finger states we think it does
{ const a = analyzeHand(hand(A({ thumb: "out", splay: 12 }))); assert.equal(a.extendedCount, 5); assert.ok(a.spread > 0.42, "spread " + a.spread); }
{ const a = analyzeHand(hand(A({ thumb: "tucked", index: "curl", middle: "curl", ring: "curl", pinky: "curl" }))); assert.equal(a.extendedCount, 0); }

const open = want(A({ thumb: "out", splay: 12 }), "open-palm", "open palm");
assert.ok(open.score >= 0.5 && open.score <= 1, "score range");
want(A({ thumb: "tucked", splay: 2 }), "stop", "stop (fingers together, upright)");
want(A({ thumb: "out", splay: 2 }), "stop", "stop with thumb out");
want(A({ thumb: "out", splay: 12, rot: 90 }), "open-palm", "open palm sideways is not a stop sign");
want(A({ thumb: "tucked", index: "curl", middle: "curl", ring: "curl", pinky: "curl" }), "fist", "fist with thumb resting on the index finger (must not be a pinch)");
want(A({ thumb: "up", index: "curl", middle: "curl", ring: "curl", pinky: "curl" }), "thumbs-up", "thumbs up");
want(A({ thumb: "down", index: "curl", middle: "curl", ring: "curl", pinky: "curl" }), "thumbs-down", "thumbs down");
want(A({ thumb: "tucked", ring: "curl", pinky: "curl", splay: 10 }), "peace", "peace");
want(A({ thumb: "tucked", middle: "curl", ring: "curl", pinky: "curl" }), "pointing", "pointing");
want(A({ thumb: "out", middle: "curl", ring: "curl", splay: 10 }), "i-love-you", "I love you sign");
want(A({ thumb: "touch", index: "bent" }), "ok", "OK sign");
want(A({ thumb: "touch", index: "bent", middle: "curl", ring: "curl", pinky: "curl" }), "pinch", "pinch");
want(A({ thumb: "tucked", index: "curl", ring: "curl", pinky: "curl" }), null, "only the middle finger up matches no gesture");
want(A({ thumb: "tucked", index: "ext", middle: "ext", ring: "ext", pinky: "curl", splay: 6 }), null, "three fingers matches no gesture");
// peace needs the two fingers apart
want(A({ thumb: "tucked", ring: "curl", pinky: "curl", splay: 0 }), null, "two fingers together is not a peace sign");
// rotation and mirroring do not change finger-based gestures
for (const rot of [0, 45, 90, 180, 270]) for (const mirror of [false, true]) {
  want({ ...A({ thumb: "tucked", ring: "curl", pinky: "curl", splay: 10 }), rot, mirror }, "peace", `peace rot ${rot} mirror ${mirror}`);
  want({ ...A({ thumb: "tucked", middle: "curl", ring: "curl", pinky: "curl" }), rot, mirror }, "pointing", `pointing rot ${rot}`);
  want({ ...A({ thumb: "tucked", index: "curl", middle: "curl", ring: "curl", pinky: "curl" }), rot, mirror }, "fist", `fist rot ${rot}`);
  want({ ...A({ thumb: "out", splay: 12 }), rot, mirror }, "open-palm", `open palm rot ${rot}`);
}
// thumbs up is about the image, so turning the hand upside down makes it a thumbs down
want({ ...A({ thumb: "up", index: "curl", middle: "curl", ring: "curl", pinky: "curl" }), rot: 180 }, "thumbs-down", "thumbs-up upside down");
// deterministic
{ const h = hand(A({ thumb: "out" })); assert.deepEqual(classifyStatic(h), classifyStatic(h)); }
assert.throws(() => classifyStatic([{ x: 0, y: 0 }]), /21 landmarks/);
assert.equal(GESTURES.length, 11);
assert.deepEqual(new Set(GESTURES.map((g) => g.id)).size, 11);

// waving needs movement over time
const feed = (fn: (t: number) => number, open = true, ms = 1500, fps = 30) => { const w = new WaveDetector(); let r = false; for (let t = 0; t <= ms; t += 1000 / fps) r = w.push(t, fn(t), 100, open); return r; };
assert.equal(feed((t) => 300 + 80 * Math.sin((2 * Math.PI * 3 * t) / 1000)), true, "3 Hz wave");
assert.equal(feed((t) => 300 + 80 * Math.sin((2 * Math.PI * 2 * t) / 1000)), true, "2 Hz wave");
assert.equal(feed(() => 300), false, "still hand");
assert.equal(feed((t) => 300 + t * 0.2), false, "hand drifting one way");
assert.equal(feed((t) => 300 + 80 * Math.sin((2 * Math.PI * 3 * t) / 1000), false), false, "closed hand moving side to side");
assert.equal(feed((t) => 300 + 5 * Math.sin((2 * Math.PI * 3 * t) / 1000)), false, "tiny tremor");
assert.equal(feed((t) => 300 + 80 * Math.sin((2 * Math.PI * 3 * t) / 1000), true, 150), false, "too short to judge");
{ const w = new WaveDetector(); for (let t = 0; t < 1500; t += 33) w.push(t, 300 + 80 * Math.sin((2 * Math.PI * 3 * t) / 1000), 100, true); assert.ok(w.waving()); w.reset(); assert.equal(w.waving(), false); }

assert.equal(directionOf(1, 0), "right"); assert.equal(directionOf(-1, 0), "left"); assert.equal(directionOf(0, -1), "up"); assert.equal(directionOf(0, 1), "down"); assert.equal(directionOf(0.01, 0.01), "still");
console.log("gesture classifier: all checks passed");
