"use client";
import { GESTURE_NAME, GOOGLE_EQUIVALENT, type FingerName } from "@/lib/gesture/classify";
import { SIGN_FILE, type FrameResult } from "@/lib/gesture/engine";
import { signText, viewOf, type Mode } from "@/lib/gesture/labels";
import { isClose } from "@/lib/gesture/signs";

export const BTN = "rounded-md border border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500 hover:text-white disabled:opacity-40";
export const GO = "rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40";
export const CARD = "rounded-xl border border-slate-800 bg-slate-900/80 p-4";
export const H3 = "text-[13px] font-semibold uppercase tracking-wider text-slate-400";
export const FINGERS: FingerName[] = ["thumb", "index", "middle", "ring", "pinky"];
const STATE_CLS = { extended: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300", curled: "border-slate-600 bg-slate-800 text-slate-300", partial: "border-amber-500/40 bg-amber-500/10 text-amber-200" } as const;

export interface Stats { frames: number; totalMs: number; started: number }
export interface HistoryItem { t: string; label: string; score: number }

/** The per-hand readout: gesture, rule score, model confidence, fingers, movement. */
export function ResultsPanel({ frame, history, stats, target, mode = "gestures", signTarget }: { frame: FrameResult | null; history: HistoryItem[]; stats: Stats; target?: string | null; mode?: Mode; signTarget?: string | null }) {
  const hands = frame?.hands ?? [], ms = frame?.ms ?? null, view = viewOf(frame, mode), signs = mode === "signs";
  const elapsed = stats.frames > 1 ? (performance.now() - stats.started) / 1000 : 0;
  return (
    <aside className="space-y-3" aria-label="Detection results" data-testid="results">
      <section className={CARD}>
        <h2 className={H3}>Hands found: <span data-testid="hand-count" className="text-white">{hands.length}</span></h2>
        {hands.length === 0 && <p className="mt-3 text-sm text-slate-400" data-testid="no-hands">No hand detected. Nothing is shown unless the model actually finds one.</p>}
        {hands.map((h, i) => (
          <div key={i} className="mt-3 rounded-lg border border-slate-800 p-3 text-sm" data-testid="hand">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-lg font-semibold text-white" data-testid="gesture-name">{signs ? (view.labels[i] ?? "No close reference sign") : h.gesture ? GESTURE_NAME[h.gesture] : "No recognised gesture"}</p>
              <span className="text-xs text-slate-400">Hand {i + 1}</span>
            </div>
            {signs && signTarget && <p className={`mt-1 text-xs font-semibold ${view.ids[i] === signTarget ? "text-emerald-300" : "text-amber-300"}`} data-testid="sign-target-match">{view.ids[i] === signTarget ? "✓ Matches the sign you chose" : "Not the chosen sign yet"}</p>}
            {signs && (
              <div className="mt-2 rounded-md border border-sky-500/30 bg-sky-500/5 px-2.5 py-2 text-xs" data-testid="sign-row">
                <p className="font-semibold text-sky-200">Closest reference signs{view.pair ? " (this hand on its own)" : ""}</p>
                <ol className="mt-1 space-y-0.5" data-testid="sign-list">{h.signs.map((m, k) => <li key={m.id} className="flex justify-between gap-2 text-slate-200"><span>{k + 1}. {signText(m)}{m.twoHand ? " (two hands)" : ""}</span><span className="text-slate-400">match {Math.round(m.score * 100)}%{k === 0 && !isClose(SIGN_FILE, m) ? " · not close" : ""}</span></li>)}</ol>
                {h.signs[0]?.close && <p className="mt-1 text-amber-200" data-testid="sign-lookalike">Look-alike: {h.signs[1] && signText(h.signs[1])} has almost the same hand shape as {signText(h.signs[0])}, so the shape alone cannot tell them apart.</p>}
              </div>
            )}
            {!signs && target && h.gesture && <p className={`mt-1 text-xs font-semibold ${h.gesture === target ? "text-emerald-300" : "text-amber-300"}`} data-testid="target-match">{h.gesture === target ? "✓ Matches the gesture you chose" : `Not the chosen gesture (${GESTURE_NAME[target as keyof typeof GESTURE_NAME] ?? target})`}</p>}
            {!signs && <p className="mt-1 text-xs text-slate-400">{h.reason}</p>}
            {!signs && <div className="mt-2 rounded-md border border-violet-500/30 bg-violet-500/5 px-2.5 py-1.5 text-xs" data-testid="google-row">
              <span className="text-violet-200">Google&apos;s trained classifier: </span>
              <strong className="text-white" data-testid="google-name">{h.google ? h.google.name : "none of its 7"}</strong>
              {h.google && <span className="ml-1 text-slate-300" data-testid="google-score">· {Math.round(h.google.score * 100)}% model score</span>}
              {h.google && h.gesture && GOOGLE_EQUIVALENT[h.gesture] && <span className={`ml-2 font-semibold ${GOOGLE_EQUIVALENT[h.gesture] === h.google.label ? "text-emerald-300" : "text-amber-300"}`} data-testid="agree">{GOOGLE_EQUIVALENT[h.gesture] === h.google.label ? "✓ agrees with the rules" : "differs from the rules"}</span>}
            </div>}
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              <dt className="text-slate-400">{signs ? "Sign match score" : "Gesture rule score"}</dt><dd className="text-right text-slate-100" data-testid="rule-score">{signs ? (view.labels[i] ? `${Math.round(view.scores[i] * 100)}%` : "–") : h.gesture ? `${Math.round(h.ruleScore * 100)}%` : "–"}</dd>
              <dt className="text-slate-400">Hand detection (model)</dt><dd className="text-right text-slate-100" data-testid="detect-score">{Math.round(h.detection * 100)}%</dd>
              <dt className="text-slate-400">Fingers extended</dt><dd className="text-right text-slate-100">{h.analysis.extendedCount} of 5</dd>
              <dt className="text-slate-400">Thumb–index distance</dt><dd className="text-right text-slate-100">{h.analysis.pinchDistance.toFixed(2)} hand sizes</dd>
              <dt className="text-slate-400">Movement</dt><dd className="text-right text-slate-100">{h.direction === "still" ? "still" : `${h.direction}, ${h.speed.toFixed(1)} hand sizes/s`}</dd>
            </dl>
            <details className="mt-2 text-[11px] text-slate-400"><summary className="cursor-pointer">Measurements</summary>
              <table className="mt-1 w-full text-left" data-testid="measurements"><thead><tr><th>Finger</th><th>Reach ratio</th><th>Bend angle</th></tr></thead>
                <tbody>{FINGERS.map((f) => <tr key={f} data-finger={f}><td className="capitalize">{f}</td><td data-k="ratio">{h.analysis.fingers[f].ratio.toFixed(2)}</td><td data-k="angle">{Math.round(h.analysis.fingers[f].angle)}°</td></tr>)}</tbody></table>
              <p className="mt-1">Fingertip spread {h.analysis.spread.toFixed(2)} · index–middle gap {h.analysis.vGap.toFixed(2)} · hand tilt from upright {Math.round(h.analysis.tiltFromUp)}° · thumb direction ({h.analysis.thumbDir.dx.toFixed(2)}, {h.analysis.thumbDir.dy.toFixed(2)})</p>
            </details>
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Finger status">
              {FINGERS.map((f) => <li key={f} className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${STATE_CLS[h.analysis.fingers[f].state]}`}>{f}: {h.analysis.fingers[f].state}</li>)}
            </ul>
          </div>
        ))}
        {signs && frame && frame.pair.length > 0 && (
          <div className="mt-3 rounded-lg border border-sky-500/30 p-3 text-xs" data-testid="pair-row">
            <p className="font-semibold text-sky-200">Two-hand signs{view.pair ? "" : " (none close enough)"}</p>
            <ol className="mt-1 space-y-0.5">{frame.pair.map((m, k) => <li key={m.id} className="flex justify-between gap-2 text-slate-200"><span>{k + 1}. {signText(m)}</span><span className="text-slate-400">match {Math.round(m.score * 100)}%</span></li>)}</ol>
          </div>
        )}
        <p className="mt-3 text-[11px] leading-snug text-slate-500">{signs ? "The match score shows how close the hand shape is to the single reference picture. It is not a probability that the sign is right." : "The rule score shows how clearly the finger rules were met. It is not a probability that the label is right."}</p>
      </section>
      <section className={CARD}>
        <h2 className={H3}>Processing</h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <dt className="text-slate-400">Last detection time</dt><dd className="text-right text-slate-100" data-testid="ms">{ms == null ? "–" : `${ms.toFixed(1)} ms`}</dd>
          <dt className="text-slate-400">Frames processed</dt><dd className="text-right text-slate-100" data-testid="frames">{stats.frames}</dd>
          <dt className="text-slate-400">Average per frame</dt><dd className="text-right text-slate-100">{stats.frames ? `${(stats.totalMs / stats.frames).toFixed(1)} ms` : "–"}</dd>
          <dt className="text-slate-400">Throughput</dt><dd className="text-right text-slate-100">{elapsed > 0 ? `${(stats.frames / elapsed).toFixed(1)} frames/s` : "–"}</dd>
        </dl>
      </section>
      <section className={CARD}>
        <h2 className={H3}>Recognition history</h2>
        {history.length === 0 ? <p className="mt-2 text-xs text-slate-500">Nothing recognised yet.</p> : (
          <ol className="mt-2 max-h-44 space-y-1 overflow-auto text-xs" data-testid="history">
            {history.slice().reverse().map((h, i) => <li key={i} className="flex justify-between gap-2 text-slate-300"><span>{h.label}</span><span className="text-slate-500">{h.t} · rule {Math.round(h.score * 100)}%</span></li>)}
          </ol>
        )}
      </section>
    </aside>
  );
}
