import { GESTURE_NAME } from "./classify";
import { SIGN_FILE, type FrameResult } from "./engine";
import { isClose, type SignMatch } from "./signs";

export type Mode = "gestures" | "signs";
export const signText = (m: Pick<SignMatch, "group" | "label">) => (m.group === "letter" ? `Letter ${m.label}` : m.group === "number" ? `Number ${m.label}` : m.label);

export interface View { /** Name shown for each hand, or null for none */ labels: (string | null)[]; /** 0..1 score behind each label */ scores: number[]; /** Two-hand sign, when it fits better than treating the hands separately */ pair: SignMatch | null; /** Sign id behind each label (sign mode) */ ids: (string | null)[] }
type F = Pick<FrameResult, "hands" | "pair">;
/** What to call each hand in the current mode */
export function viewOf(frame: F | null, mode: Mode): View {
  if (!frame) return { labels: [], scores: [], pair: null, ids: [] };
  if (mode === "gestures") return { labels: frame.hands.map((h) => (h.gesture ? GESTURE_NAME[h.gesture] : null)), scores: frame.hands.map((h) => h.ruleScore), pair: null, ids: frame.hands.map(() => null) };
  const pair = frame.pair[0] && isClose(SIGN_FILE, frame.pair[0]) ? frame.pair[0] : null;
  if (pair) return { labels: frame.hands.map(() => `${signText(pair)} (two hands)`), scores: frame.hands.map(() => pair.score), pair, ids: frame.hands.map(() => pair.id) };
  return { labels: frame.hands.map((h) => (h.signs[0] && isClose(SIGN_FILE, h.signs[0]) ? signText(h.signs[0]) : null)), scores: frame.hands.map((h) => h.signs[0]?.score ?? 0), pair: null, ids: frame.hands.map((h) => (h.signs[0] && isClose(SIGN_FILE, h.signs[0]) ? h.signs[0].id : null)) };
}
