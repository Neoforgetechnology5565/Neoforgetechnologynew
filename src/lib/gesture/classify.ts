/**
 * Gesture classification from 21 hand landmarks (MediaPipe hand topology).
 * Pure geometry, no model and no randomness: the same landmarks always give the same answer.
 * Static gestures are rules over finger extension, fingertip distances and hand direction.
 * Waving is dynamic, so it needs several frames (see WaveDetector).
 * The "rule score" is how comfortably the rules were met (0 to 1). It is NOT a probability.
 */
export interface Pt { x: number; y: number; z?: number }

export type GestureId = "open-palm" | "fist" | "thumbs-up" | "thumbs-down" | "peace" | "pointing" | "ok" | "pinch" | "stop" | "wave" | "i-love-you";
export type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";
export type FingerState = "extended" | "curled" | "partial";

export const GESTURES: { id: GestureId; name: string; blurb: string; how: string; dynamic?: boolean }[] = [
  { id: "open-palm", name: "Open palm", blurb: "An open hand with all five fingers extended.", how: "All five fingers extended and spread; the hand is not an upright, closed-up stop sign." },
  { id: "fist", name: "Closed fist", blurb: "A closed fist, told apart from an open palm.", how: "All four fingers curled in towards the palm and the thumb not raised or lowered." },
  { id: "thumbs-up", name: "Thumbs up", blurb: "Approval or confirmation.", how: "Four fingers curled, thumb extended and pointing up in the image." },
  { id: "peace", name: "Peace sign", blurb: "The V shape made with two fingers.", how: "Index and middle fingers extended and apart, ring and little fingers curled." },
  { id: "pointing", name: "Pointing", blurb: "An extended index finger.", how: "Only the index finger is extended; the other fingers are curled (thumb free)." },
  { id: "ok", name: "OK sign", blurb: "A ring made by thumb and index finger.", how: "Thumb tip and index tip touch while middle, ring and little fingers stay extended." },
  { id: "pinch", name: "Pinch", blurb: "Thumb and index finger drawn together.", how: "Thumb tip and index tip touch while the other fingers are not all extended; the tip distance is reported." },
  { id: "thumbs-down", name: "Thumbs down", blurb: "Disapproval or rejection.", how: "Four fingers curled, thumb extended and pointing down in the image." },
  { id: "i-love-you", name: "I love you sign", blurb: "Thumb, index and little finger out; middle and ring fingers down.", how: "Thumb, index finger and little finger extended while the middle and ring fingers are curled. Also one of Google's 7 built-in gestures." },
  { id: "wave", name: "Hand wave", blurb: "Side-to-side movement of an open hand.", how: "An open hand whose wrist moves left and right several times within about a second. Needs video or live camera.", dynamic: true },
  { id: "stop", name: "Stop gesture", blurb: "An upright palm held out, fingers together.", how: "Four fingers extended and close together, with the hand pointing up in the image." },
];
/** The rule gestures that Google's classifier also knows, so the two answers can be compared */
export const GOOGLE_EQUIVALENT: Partial<Record<GestureId, string>> = { fist: "Closed_Fist", "open-palm": "Open_Palm", pointing: "Pointing_Up", "thumbs-up": "Thumb_Up", "thumbs-down": "Thumb_Down", peace: "Victory", "i-love-you": "ILoveYou" };
export const GESTURE_NAME: Record<GestureId, string> = Object.fromEntries(GESTURES.map((g) => [g.id, g.name])) as Record<GestureId, string>;

export const WRIST = 0;
const FINGERS: Record<FingerName, [number, number, number, number]> = { thumb: [1, 2, 3, 4], index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], pinky: [17, 18, 19, 20] };

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
/** Angle at b (degrees) formed by a-b-c. */
export function angleAt(a: Pt, b: Pt, c: Pt): number {
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
  const m = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (m === 0) return 0;
  return (Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / m))) * 180) / Math.PI;
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export interface HandAnalysis {
  scale: number;
  fingers: Record<FingerName, { state: FingerState; ratio: number; angle: number }>;
  extendedCount: number;
  /** Thumb tip to index tip distance, in hand sizes (wrist to middle knuckle). */
  pinchDistance: number;
  /** Mean gap between neighbouring fingertips (index..little), in hand sizes. */
  spread: number;
  /** Gap between index and middle fingertips, in hand sizes. */
  vGap: number;
  /** Degrees between the hand direction (wrist to middle knuckle) and straight up in the image. 0 = up, 180 = down. */
  tiltFromUp: number;
  /** Thumb direction in the image: dy < 0 is up. Unit vector from thumb knuckle to thumb tip. */
  thumbDir: { dx: number; dy: number };
}

export function analyzeHand(p: Pt[]): HandAnalysis {
  if (p.length < 21) throw new Error("A hand needs 21 landmarks");
  const scale = Math.max(1e-6, d(p[0], p[9]));
  const fingers = {} as HandAnalysis["fingers"];
  (Object.keys(FINGERS) as FingerName[]).forEach((f) => {
    const [mcp, pip, dip, tip] = FINGERS[f];
    if (f === "thumb") {
      const angle = angleAt(p[2], p[3], p[4]);
      const ratio = d(p[4], p[5]) / scale; // thumb tip away from the index knuckle
      const state: FingerState = angle > 140 && ratio > 0.6 ? "extended" : ratio < 0.42 || angle < 110 ? "curled" : "partial";
      fingers[f] = { state, ratio, angle };
    } else {
      const angle = angleAt(p[mcp], p[pip], p[dip]);
      const ratio = d(p[tip], p[0]) / Math.max(1e-6, d(p[mcp], p[0]));
      const state: FingerState = angle > 150 && ratio > 1.45 ? "extended" : ratio < 1.3 || angle < 115 ? "curled" : "partial";
      fingers[f] = { state, ratio, angle };
    }
  });
  const names = Object.keys(FINGERS) as FingerName[];
  const extendedCount = names.filter((n) => fingers[n].state === "extended").length;
  const spread = (d(p[8], p[12]) + d(p[12], p[16]) + d(p[16], p[20])) / 3 / scale;
  const hx = p[9].x - p[0].x, hy = p[9].y - p[0].y;
  const tiltFromUp = (Math.acos(Math.max(-1, Math.min(1, -hy / Math.max(1e-6, Math.hypot(hx, hy))))) * 180) / Math.PI;
  const tx = p[4].x - p[2].x, ty = p[4].y - p[2].y, tl = Math.max(1e-6, Math.hypot(tx, ty));
  return { scale, fingers, extendedCount, pinchDistance: d(p[4], p[8]) / scale, spread, vGap: d(p[8], p[12]) / scale, tiltFromUp, thumbDir: { dx: tx / tl, dy: ty / tl } };
}

export interface StaticResult { gesture: GestureId | null; score: number; reason: string }

/** Classify one hand from a single frame. Waving is not decided here. */
export function classifyStatic(p: Pt[]): StaticResult & { analysis: HandAnalysis } {
  const a = analyzeHand(p);
  const F = a.fingers, ext = (n: FingerName) => F[n].state === "extended", cur = (n: FingerName) => F[n].state === "curled";
  const fourCurled = cur("index") && cur("middle") && cur("ring") && cur("pinky");
  const upright = a.tiltFromUp <= 40;
  const fingerMargin = (names: FingerName[], want: "extended" | "curled") => {
    // 1 when each finger is clearly in the wanted state, lower when it only just passes
    const vals = names.map((n) => (want === "extended" ? clamp01((F[n].ratio - (n === "thumb" ? 0.55 : 1.4)) / (n === "thumb" ? 0.5 : 0.5)) : clamp01(((n === "thumb" ? 0.5 : 1.35) - F[n].ratio) / (n === "thumb" ? 0.3 : 0.35))));
    return vals.reduce((s, v) => s + v, 0) / vals.length;
  };
  const score = (...parts: number[]) => Math.round(clamp01(0.5 + 0.5 * (parts.reduce((s, v) => s + v, 0) / parts.length)) * 100) / 100;
  const done = (gesture: GestureId | null, s: number, reason: string) => ({ gesture, score: s, reason, analysis: a });

  // A fist can rest the thumb against a fully curled index finger; a real pinch or OK ring has an index finger that is still bent out towards the thumb.
  const indexBent = F.index.ratio > 1.05 && F.index.angle > 50;
  const tipsClose = a.pinchDistance < 0.38 && indexBent;
  // Touching thumb and index tip: OK sign when the other three are up, otherwise a pinch
  if (tipsClose) {
    const others = (["middle", "ring", "pinky"] as FingerName[]).filter(ext).length;
    if (others >= 2 && ext("middle") && ext("ring")) return done("ok", score(clamp01((0.38 - a.pinchDistance) / 0.25), fingerMargin(["middle", "ring"], "extended")), "Thumb and index tips touch, middle and ring fingers extended");
    if (others < 3) return done("pinch", score(clamp01((0.38 - a.pinchDistance) / 0.25)), "Thumb and index tips touch, other fingers not all extended");
  }
  if (fourCurled && ext("thumb")) {
    if (a.thumbDir.dy < -0.6) return done("thumbs-up", score(fingerMargin(["index", "middle", "ring", "pinky"], "curled"), clamp01((-a.thumbDir.dy - 0.6) / 0.4)), "Four fingers curled, thumb extended and pointing up");
    if (a.thumbDir.dy > 0.6) return done("thumbs-down", score(fingerMargin(["index", "middle", "ring", "pinky"], "curled"), clamp01((a.thumbDir.dy - 0.6) / 0.4)), "Four fingers curled, thumb extended and pointing down");
  }
  if (fourCurled && !ext("thumb")) return done("fist", score(fingerMargin(["index", "middle", "ring", "pinky"], "curled")), "All four fingers curled and the thumb is not raised");
  if (ext("thumb") && ext("index") && ext("pinky") && cur("middle") && cur("ring")) return done("i-love-you", score(fingerMargin(["thumb", "index", "pinky"], "extended"), fingerMargin(["middle", "ring"], "curled")), "Thumb, index and little finger extended; middle and ring curled");
  if (ext("index") && ext("middle") && cur("ring") && cur("pinky") && !tipsClose) {
    const gap = a.vGap;
    if (gap > 0.4) return done("peace", score(fingerMargin(["index", "middle"], "extended"), fingerMargin(["ring", "pinky"], "curled"), clamp01((gap - 0.4) / 0.3)), "Index and middle extended and apart, ring and little curled");
  }
  if (ext("index") && cur("middle") && cur("ring") && cur("pinky")) return done("pointing", score(fingerMargin(["index"], "extended"), fingerMargin(["middle", "ring", "pinky"], "curled")), "Only the index finger is extended");
  const fourExt = ext("index") && ext("middle") && ext("ring") && ext("pinky");
  if (fourExt) {
    const m = fingerMargin(["index", "middle", "ring", "pinky"], "extended");
    if (upright && a.spread < 0.42) return done("stop", score(m, clamp01((0.42 - a.spread) / 0.2), clamp01((40 - a.tiltFromUp) / 40)), "Four fingers extended and together, hand upright");
    return done("open-palm", score(m, ext("thumb") ? 1 : 0.4), ext("thumb") ? "All five fingers extended" : "Four fingers extended, thumb not extended");
  }
  return done(null, 0, "No gesture rule matched");
}

/** Detects a wave from a short history of one hand: an open hand whose wrist swings left and right. */
export class WaveDetector {
  private h: { t: number; x: number; open: boolean; scale: number }[] = [];
  constructor(private windowMs = 1200, private minReversals = 3, private minSwing = 0.5) {}
  reset() { this.h = []; }
  /** x is the wrist x in pixels, t in milliseconds. Returns true while a wave is in progress. */
  push(t: number, x: number, scale: number, open: boolean): boolean {
    this.h.push({ t, x, open, scale });
    while (this.h.length && t - this.h[0].t > this.windowMs) this.h.shift();
    return this.waving();
  }
  waving(): boolean {
    const h = this.h;
    if (h.length < 6) return false;
    if (h.filter((s) => s.open).length / h.length < 0.7) return false;
    const scale = h.reduce((s, v) => s + v.scale, 0) / h.length;
    let rev = 0, dir = 0, anchor = h[0].x, swingMax = 0;
    for (let i = 1; i < h.length; i++) {
      const dx = h[i].x - anchor;
      if (Math.abs(dx) > 0.25 * scale) {
        const nd = Math.sign(dx);
        if (dir !== 0 && nd !== dir) { rev++; swingMax = Math.max(swingMax, Math.abs(dx)); }
        dir = nd; anchor = h[i].x;
      }
    }
    const xs = h.map((s) => s.x), range = Math.max(...xs) - Math.min(...xs);
    return rev >= this.minReversals && range >= this.minSwing * scale && swingMax > 0;
  }
  /** Swing size in hand sizes, for display. */
  swing(): number { if (this.h.length < 2) return 0; const xs = this.h.map((s) => s.x), s = this.h.reduce((q, v) => q + v.scale, 0) / this.h.length; return (Math.max(...xs) - Math.min(...xs)) / s; }
}

export function directionOf(dx: number, dy: number, minSpeed = 0.15): string {
  if (Math.hypot(dx, dy) < minSpeed) return "still";
  const ang = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const names = ["right", "up-right", "up", "up-left", "left", "down-left", "down", "down-right"];
  return names[((Math.round(ang / 45) % 8) + 8) % 8];
}
