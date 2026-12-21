import type { GestureId } from "./classify";

export interface GestureSample { id: string; file: string; title: string; note: string; /** What the demo is expected to show, checked by the browser test. Omitted when not claimed. */ expects?: GestureId }
const SOURCE = "Test image from the MediaPipe project's public asset store (storage.googleapis.com/mediapipe-assets), published with the Apache-2.0 MediaPipe repository. We did not take or edit it.";
export const SAMPLE_SOURCE = SOURCE;
export const GESTURE_SAMPLES: GestureSample[] = [
  { id: "fist", file: "fist.jpg", title: "Closed fist photo", note: "One hand, fingers curled.", expects: "fist" },
  { id: "thumb_up", file: "thumb_up.jpg", title: "Thumbs-up photo", note: "One hand, thumb raised.", expects: "thumbs-up" },
  { id: "victory", file: "victory.jpg", title: "Victory / peace photo", note: "One hand, index and middle fingers raised.", expects: "peace" },
  { id: "pointing_up", file: "pointing_up.jpg", title: "Pointing-up photo", note: "One hand, index finger raised.", expects: "pointing" },
  { id: "woman_hands", file: "woman_hands.jpg", title: "Two open hands photo", note: "Two hands, fingers extended; shows multi-hand detection." },
  { id: "right_hands", file: "right_hands.jpg", title: "Two spread hands photo", note: "Two hands with all five fingers spread.", expects: "open-palm" },
];

/** Which gesture cards have a bundled photo that the demo is expected to recognise */
export const LIBRARY_SAMPLE: Partial<Record<GestureId, string>> = { "open-palm": "right_hands", fist: "fist", "thumbs-up": "thumb_up", peace: "victory", pointing: "pointing_up" };
