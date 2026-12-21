/**
 * Sign reference matching. Each sign in the supplied reference chart was read once by the hand model and stored as 40 numbers
 * (21 landmarks relative to the wrist, scaled by hand size). A hand in view is compared with every stored shape; the closest ones are reported.
 * This is shape matching against ONE example per sign. It is not a trained recognizer, not official sign-language recognition, and it
 * cannot see movement, facial expression or context. Nothing here is a probability.
 */
import type { Pt } from "./classify";

export type SignGroup = "letter" | "number" | "word";
export interface SignDef { id: string; label: string; group: SignGroup; /** One feature vector per hand (1 or 2) */ hands: number[][]; note?: string }
export interface SignFile { version: 1; source: string; threshold: number; maxDistance: number; signs: SignDef[]; excluded: { label: string; reason: string }[] }
export interface SignMatch { id: string; label: string; group: SignGroup; distance: number; /** 0..1, 1 = identical shape. Not a probability. */ score: number; twoHand: boolean; /** Reference shapes that look nearly the same as the best match */ close: boolean }

export const FEATURE_LEN = 40;
const d2 = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Landmarks (pixel coordinates, y down) to wrist-relative, hand-size-normalised x,y for landmarks 1..20 */
export function handFeatures(p: Pt[]): number[] {
  if (p.length < 21) throw new Error("A hand needs 21 landmarks");
  const s = Math.max(1e-6, d2(p[0], p[9])), out: number[] = [];
  for (let i = 1; i < 21; i++) out.push((p[i].x - p[0].x) / s, (p[i].y - p[0].y) / s);
  return out;
}
export const mirrorF = (f: number[]) => f.map((v, i) => (i % 2 === 0 ? -v : v));
export function rotateF(f: number[], deg: number): number[] {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), o: number[] = [];
  for (let i = 0; i < f.length; i += 2) o.push(f[i] * c - f[i + 1] * s, f[i] * s + f[i + 1] * c);
  return o;
}
/** Root-mean-square difference per coordinate */
export function rms(a: number[], b: number[]): number { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s / a.length); }

/** The reference is compared at a few small tilts, because a real hand is never held at exactly the angle in the chart. Direction still matters (H is not U). */
export const TILTS = [-16, -8, 0, 8, 16];
const variantCache = new WeakMap<SignDef, number[][][]>();
const variants = (s: SignDef) => { let v = variantCache.get(s); if (!v) { v = s.hands.map((h) => TILTS.map((t) => rotateF(h, t))); variantCache.set(s, v); } return v; };
/** Distance from a query hand to one reference hand: best over small tilts and over mirroring (left or right hand) */
function handDist(q: number[], qm: number[], ref: number[][]): number { let best = Infinity; for (const v of ref) { const a = rms(q, v), b = rms(qm, v); if (a < best) best = a; if (b < best) best = b; } return best; }

/** If the runner-up is this close to the winner, the shape alone cannot separate them */
const LOOKALIKE_GAP = 0.06;
const toScore = (d: number, max: number) => Math.max(0, Math.min(1, 1 - d / max));
function finish(file: SignFile, items: { s: SignDef; d: number; two: boolean }[], top: number): SignMatch[] {
  items.sort((a, b) => a.d - b.d);
  const best = items[0]?.d ?? Infinity;
  return items.slice(0, top).map((x) => ({ id: x.s.id, label: x.s.label, group: x.s.group, distance: x.d, score: toScore(x.d, file.maxDistance), twoHand: x.two, close: x !== items[0] ? false : (items[1] ? items[1].d - best < LOOKALIKE_GAP : false) }));
}

/** Closest single-hand reference signs for one hand */
export function matchHand(file: SignFile, f: number[], top = 3): SignMatch[] {
  const qm = mirrorF(f), items = file.signs.filter((s) => s.hands.length === 1).map((s) => ({ s, d: handDist(f, qm, variants(s)[0]), two: false }));
  return finish(file, items, top);
}
/** Closest two-hand reference signs for a pair of hands (either hand may be first) */
export function matchPair(file: SignFile, a: number[], b: number[], top = 3): SignMatch[] {
  const am = mirrorF(a), bm = mirrorF(b);
  const items = file.signs.filter((s) => s.hands.length === 2).map((s) => { const v = variants(s); const straight = (handDist(a, am, v[0]) + handDist(b, bm, v[1])) / 2, swapped = (handDist(a, am, v[1]) + handDist(b, bm, v[0])) / 2; return { s, d: Math.min(straight, swapped), two: true }; });
  return finish(file, items, top);
}
export const isClose = (file: SignFile, m: SignMatch | undefined) => !!m && m.distance <= file.threshold;
