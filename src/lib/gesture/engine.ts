"use client";
/** Browser hand detection with the MediaPipe Gesture Recognizer (hand landmarks plus Google's 7-gesture classifier), self-hosted under /mediapipe (nothing is fetched from a third party, nothing is uploaded). */
import type { GestureRecognizer } from "@mediapipe/tasks-vision";
import { classifyStatic, directionOf, WaveDetector, WRIST, type GestureId, type HandAnalysis, type Pt } from "./classify";
import { handFeatures, matchHand, matchPair, type SignFile, type SignMatch } from "./signs";
import SIGN_JSON from "./sign-templates.json";

export const SIGN_FILE = SIGN_JSON as unknown as SignFile;

/** Google's built-in gesture labels, as stored in the model, with readable names */
export const GOOGLE_GESTURES: { label: string; name: string }[] = [
  { label: "Closed_Fist", name: "Closed fist" }, { label: "Open_Palm", name: "Open palm" }, { label: "Pointing_Up", name: "Pointing up" }, { label: "Thumb_Up", name: "Thumbs up" },
  { label: "Thumb_Down", name: "Thumbs down" }, { label: "Victory", name: "Victory / peace" }, { label: "ILoveYou", name: "I love you" },
];
export const googleName = (label: string) => GOOGLE_GESTURES.find((g) => g.label === label)?.name ?? label;

export interface HandResult {
  /** Closest sign-chart shapes for this hand (single-hand signs), best first */
  signs: SignMatch[];
  /** Google's trained classifier for the same hand (its own softmax score, 0..1). null when it matched none of its 7 gestures. */
  google: { label: string; name: string; score: number } | null;
  /** Normalised landmarks (0..1) exactly as returned by the model */
  landmarks: Pt[];
  /** Model's own hand-presence score (0..1) */
  detection: number;
  gesture: GestureId | null;
  /** How comfortably the rules were met, 0..1. Not a probability. */
  ruleScore: number;
  reason: string;
  analysis: HandAnalysis;
  waving: boolean;
  /** Wrist movement in hand-sizes per second, and its direction */
  speed: number;
  direction: string;
  box: { x: number; y: number; w: number; h: number };
}
export interface FrameResult { hands: HandResult[]; ms: number; width: number; height: number; /** Closest two-hand sign-chart shapes when two hands are in view */ pair: SignMatch[] }

type Mode = "IMAGE" | "VIDEO";
/** Passed on every mode switch: setOptions({ runningMode }) alone quietly drops numHands back to 1 */
const HAND_OPTS = { numHands: 2, minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 };
let loading: Promise<GestureRecognizer> | null = null;
let mode: Mode | null = null;
let lastTs = 0;

export function loadHandModel(): Promise<GestureRecognizer> {
  if (!loading) {
    loading = (async () => {
      const { FilesetResolver, GestureRecognizer } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      const lm = await GestureRecognizer.createFromOptions(fileset, { baseOptions: { modelAssetPath: "/mediapipe/gesture_recognizer.task", delegate: "CPU" }, runningMode: "IMAGE", ...HAND_OPTS });
      mode = "IMAGE";
      return lm;
    })().catch((e) => { loading = null; throw e; });
  }
  return loading;
}

async function setMode(lm: GestureRecognizer, m: Mode) { if (mode !== m) { await lm.setOptions({ runningMode: m, ...HAND_OPTS }); mode = m; if (m === "VIDEO") lastTs = 0; } }

type Slot = { x: number; y: number; t: number; wave: WaveDetector };

/** Follows up to two hands across frames so each one has its own wave history and speed. */
export class HandTracker {
  private slots: Slot[] = [];
  reset() { this.slots = []; }
  process(raw: { landmarks: Pt[]; detection: number; google: HandResult["google"] }[], w: number, h: number, tMs: number): HandResult[] {
    const used = new Set<number>(), out: HandResult[] = [];
    for (const r of raw) {
      const px = r.landmarks.map((p) => ({ x: p.x * w, y: p.y * h, z: p.z }));
      const c = classifyStatic(px), wr = px[WRIST];
      let si = -1, best = Infinity;
      this.slots.forEach((s, i) => { if (used.has(i)) return; const dd = Math.hypot(s.x - wr.x, s.y - wr.y); if (dd < best) { best = dd; si = i; } });
      // A waving hand can travel several hand sizes between two samples, so with one hand and one slot they are always the same hand; with two hands the nearest wins
      const same = si >= 0 && (this.slots.length === 1 && raw.length === 1 ? true : best <= c.analysis.scale * 6);
      if (!same || tMs - this.slots[si].t > 1500) { this.slots.push({ x: wr.x, y: wr.y, t: tMs, wave: new WaveDetector() }); si = this.slots.length - 1; }
      const s = this.slots[si]; used.add(si);
      const dt = Math.max(1, tMs - s.t) / 1000, first = s.t === tMs;
      const vx = first ? 0 : (wr.x - s.x) / c.analysis.scale / dt, vy = first ? 0 : (wr.y - s.y) / c.analysis.scale / dt;
      const open = c.analysis.extendedCount >= 4;
      const waving = s.wave.push(tMs, wr.x, c.analysis.scale, open);
      s.x = wr.x; s.y = wr.y; s.t = tMs;
      const xs = r.landmarks.map((p) => p.x), ys = r.landmarks.map((p) => p.y), pad = 0.02;
      const x0 = Math.max(0, Math.min(...xs) - pad), y0 = Math.max(0, Math.min(...ys) - pad), x1 = Math.min(1, Math.max(...xs) + pad), y1 = Math.min(1, Math.max(...ys) + pad);
      out.push({ signs: matchHand(SIGN_FILE, handFeatures(px), 3), google: r.google, landmarks: r.landmarks, detection: r.detection, gesture: waving ? "wave" : c.gesture, ruleScore: waving ? Math.round(Math.min(1, 0.5 + s.wave.swing() / 4) * 100) / 100 : c.score, reason: waving ? "Open hand swinging left and right" : c.reason, analysis: c.analysis, waving, speed: Math.hypot(vx, vy), direction: directionOf(vx, vy), box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } });
    }
    this.slots = this.slots.filter((s, i) => used.has(i) || tMs - s.t < 1500);
    return out;
  }
}

type Raw = { landmarks: { x: number; y: number; z: number }[][]; handedness: { score: number }[][]; gestures: { categoryName: string; score: number }[][] };
/** Two-hand signs: only meaningful when exactly two hands are in view */
const pairOf = (hands: HandResult[], w: number, h: number): SignMatch[] => hands.length === 2 ? matchPair(SIGN_FILE, handFeatures(hands[0].landmarks.map((p) => ({ x: p.x * w, y: p.y * h }))), handFeatures(hands[1].landmarks.map((p) => ({ x: p.x * w, y: p.y * h }))), 3) : [];
const toRaw = (res: Raw) => res.landmarks.map((l, i) => { const g = res.gestures[i]?.[0]; return { landmarks: l.map((p) => ({ x: p.x, y: p.y, z: p.z })), detection: res.handedness[i]?.[0]?.score ?? 0, google: g && g.categoryName && g.categoryName !== "None" ? { label: g.categoryName, name: googleName(g.categoryName), score: g.score } : null }; });

export async function detectImage(src: HTMLImageElement | HTMLCanvasElement): Promise<FrameResult> {
  const lm = await loadHandModel(); await setMode(lm, "IMAGE");
  const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width, h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  const t0 = performance.now(); const res = lm.recognize(src); const ms = performance.now() - t0;
  const hands = new HandTracker().process(toRaw(res), w, h, 0);
  return { hands, ms, width: w, height: h, pair: pairOf(hands, w, h) };
}

/** tMs must increase from call to call. Pass the same tracker for the whole clip or camera session. */
export async function detectVideoFrame(video: HTMLVideoElement, tracker: HandTracker, tMs: number): Promise<FrameResult> {
  const lm = await loadHandModel(); await setMode(lm, "VIDEO");
  const ts = Math.max(lastTs + 1, Math.round(tMs)); lastTs = ts;
  const t0 = performance.now(); const res = lm.recognizeForVideo(video, ts); const ms = performance.now() - t0;
  const hands = tracker.process(toRaw(res), video.videoWidth, video.videoHeight, tMs);
  return { hands, ms, width: video.videoWidth, height: video.videoHeight, pair: pairOf(hands, video.videoWidth, video.videoHeight) };
}
/** Call before a new clip or camera session: the model needs timestamps that start over, which a mode switch gives it. */
export async function startVideoSession() { const lm = await loadHandModel(); await lm.setOptions({ runningMode: "IMAGE", ...HAND_OPTS }); await lm.setOptions({ runningMode: "VIDEO", ...HAND_OPTS }); mode = "VIDEO"; lastTs = 0; }
