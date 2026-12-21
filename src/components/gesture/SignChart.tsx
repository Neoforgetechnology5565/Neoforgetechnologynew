"use client";
import { SIGN_FILE } from "@/lib/gesture/engine";
import { signText } from "@/lib/gesture/labels";
import type { SignDef } from "@/lib/gesture/signs";
import { BONES } from "./draw";
import { BTN, CARD, H3 } from "./panels";

/** Skeleton drawing of a stored sign shape (21 points rebuilt from the template). We draw it ourselves from the numbers; the reference photographs are not published. */
function Skeleton({ f, label }: { f: number[]; label: string }) {
  const pts = [[0, 0], ...Array.from({ length: 20 }, (_, i) => [f[i * 2], f[i * 2 + 1]])];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - 0.15, x1 = Math.max(...xs) + 0.15, y0 = Math.min(...ys) - 0.15, y1 = Math.max(...ys) + 0.15, w = x1 - x0, h = y1 - y0, side = Math.max(w, h);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, vb = `${cx - side / 2} ${cy - side / 2} ${side} ${side}`;
  return (
    <svg viewBox={vb} role="img" aria-label={label} className="h-24 w-24 shrink-0 rounded-md bg-slate-950">
      {BONES.map(([a, b], i) => <line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke="#60a5fa" strokeWidth={side * 0.03} strokeLinecap="round" />)}
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={side * (i === 0 ? 0.035 : 0.025)} fill={i === 0 ? "#fff" : i % 4 === 0 ? "#f59e0b" : "#a78bfa"} />)}
    </svg>
  );
}

const GROUPS: { id: SignDef["group"]; title: string }[] = [{ id: "letter", title: "Letters A to Z" }, { id: "number", title: "Numbers 0 to 9" }, { id: "word", title: "Word signs" }];
/** The reference chart as hand-shape drawings, with a practise button for each sign. */
export default function SignChart({ onTry }: { onTry: (id: string) => void }) {
  const total = SIGN_FILE.signs.length;
  return (
    <section aria-label="Sign reference chart" data-testid="sign-chart">
      <p className="max-w-3xl text-sm text-slate-300">{total} reference signs from the chart you supplied. Each drawing is rebuilt from the hand landmarks the model read in the chart picture, so you can see the shape that is matched. Choose <strong>Practise</strong> to try one with your camera. {SIGN_FILE.excluded.length > 0 ? `Not readable: ${SIGN_FILE.excluded.map((e) => e.label).join(", ")}.` : "The hand model could read every picture in the chart."}</p>
      <p className="mt-2 max-w-3xl rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs text-slate-400">Several signs share almost the same shape (for example B and Wait, S and Sorry, V and 2), so a shape on its own cannot tell them apart. {SIGN_FILE.signs.filter((s) => s.hands.length === 2).map((s) => signText(s)).join(", ")} use both hands.</p>
      {GROUPS.map((g) => (
        <div key={g.id} className="mt-5">
          <h3 className={H3}>{g.title}</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {SIGN_FILE.signs.filter((s) => s.group === g.id).map((s) => (
              <li key={s.id} className={`${CARD} flex items-start gap-3`} data-testid="sign-card">
                <div className="flex gap-1">{s.hands.map((h, i) => <Skeleton key={i} f={h} label={`Hand shape for ${signText(s)}`} />)}</div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white">{signText(s)}</p>
                  {s.hands.length === 2 && <p className="text-[11px] text-sky-300">Two hands</p>}
                  {s.note && <p className="mt-1 text-[11px] leading-snug text-slate-400">{s.note}</p>}
                  <button className={`${BTN} mt-2`} onClick={() => onTry(s.id)} data-testid={`sign-try-${s.id}`}>Practise</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
