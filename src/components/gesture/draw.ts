import type { HandResult } from "@/lib/gesture/engine";
import { GESTURE_NAME } from "@/lib/gesture/classify";

/** MediaPipe hand skeleton: pairs of landmark indices */
export const BONES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const FINGER_COLOURS = ["#f59e0b", "#38bdf8", "#34d399", "#a78bfa", "#f472b6"];
const fingerOf = (i: number) => (i === 0 ? -1 : Math.min(4, Math.floor((i - 1) / 4)));

/** Draw box, skeleton, 21 landmark points and the gesture label. mirror flips x (selfie view) while keeping text readable. */
export function drawHands(ctx: CanvasRenderingContext2D, hands: HandResult[], w: number, h: number, mirror = false, view?: { labels: (string | null)[]; scores: number[] }) {
  ctx.clearRect(0, 0, w, h);
  const s = Math.max(1, Math.min(w, h) / 480), X = (x: number) => (mirror ? 1 - x : x) * w, Y = (y: number) => y * h;
  hands.forEach((hand, hi) => {
    const L = hand.landmarks;
    ctx.lineWidth = 3 * s; ctx.strokeStyle = "rgba(96,165,250,0.95)";
    for (const [a, b] of BONES) { ctx.beginPath(); ctx.moveTo(X(L[a].x), Y(L[a].y)); ctx.lineTo(X(L[b].x), Y(L[b].y)); ctx.stroke(); }
    L.forEach((p, i) => { ctx.beginPath(); ctx.fillStyle = i === 0 ? "#ffffff" : FINGER_COLOURS[fingerOf(i)]; ctx.arc(X(p.x), Y(p.y), (i % 4 === 0 && i > 0 ? 5 : 3.5) * s, 0, Math.PI * 2); ctx.fill(); });
    const b = hand.box, bx = mirror ? (1 - b.x - b.w) * w : b.x * w, by = b.y * h, bw = b.w * w, bh = b.h * h;
    ctx.lineWidth = 2 * s; ctx.strokeStyle = "rgba(167,139,250,0.95)"; ctx.setLineDash([8 * s, 5 * s]); ctx.strokeRect(bx, by, bw, bh); ctx.setLineDash([]);
    const custom = view ? view.labels[hi] : undefined;
    const label = view ? (custom ? `${custom} · ${Math.round((view.scores[hi] ?? 0) * 100)}%` : "No close reference sign") : `${hand.gesture ? GESTURE_NAME[hand.gesture] : "No gesture"}${hand.gesture ? ` · rule ${Math.round(hand.ruleScore * 100)}%` : ""}`;
    ctx.font = `600 ${15 * s}px system-ui, sans-serif`; const tw = ctx.measureText(label).width + 12 * s, th = 24 * s, ty = by - th - 3 * s < 0 ? by + 3 * s : by - th - 3 * s;
    ctx.fillStyle = "rgba(15,23,42,0.88)"; ctx.fillRect(bx, ty, tw, th); ctx.fillStyle = (view ? custom : hand.gesture) ? "#e0e7ff" : "#94a3b8"; ctx.textBaseline = "middle"; ctx.fillText(label, bx + 6 * s, ty + th / 2);
    if (!view && hand.google) { const g = `Google: ${hand.google.name} ${Math.round(hand.google.score * 100)}%`; ctx.font = `500 ${13 * s}px system-ui, sans-serif`; const gw = ctx.measureText(g).width + 12 * s, gh = 20 * s, gy = ty < by ? ty + th + 2 * s : ty + th + 2 * s; ctx.fillStyle = "rgba(76,29,149,0.88)"; ctx.fillRect(bx, gy, gw, gh); ctx.fillStyle = "#ede9fe"; ctx.fillText(g, bx + 6 * s, gy + gh / 2); }
    if (hands.length > 1) { ctx.fillStyle = "#a78bfa"; ctx.fillText(`#${hi + 1}`, bx + tw + 6 * s, ty + th / 2); }
  });
}
