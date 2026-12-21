"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DemoShell from "@/components/demos/DemoShell";
import type { Branding } from "@/lib/types";
import { GESTURES, GESTURE_NAME, GOOGLE_EQUIVALENT, type GestureId } from "@/lib/gesture/classify";
import { detectImage, detectVideoFrame, GOOGLE_GESTURES, HandTracker, loadHandModel, startVideoSession, type FrameResult, type HandResult } from "@/lib/gesture/engine";
import { GESTURE_SAMPLES, LIBRARY_SAMPLE, SAMPLE_SOURCE } from "@/lib/gesture/samples";
import { drawHands } from "./draw";
import { SIGN_FILE } from "@/lib/gesture/engine";
import { signText, viewOf, type Mode } from "@/lib/gesture/labels";
import type { SignDef } from "@/lib/gesture/signs";
import SignChart from "./SignChart";
import { BTN, CARD, GO, H3, ResultsPanel, type HistoryItem, type Stats } from "./panels";

type Tab = "live" | "image" | "video" | "library";
const TABS: { id: Tab; label: string }[] = [{ id: "live", label: "Real-time camera" }, { id: "image", label: "Upload photo" }, { id: "video", label: "Upload video" }, { id: "library", label: "Gesture library" }];
const NOTICE = "Two things run in your browser, so camera frames, photos and videos are not uploaded or stored. (1) Google's MediaPipe Gesture Recognizer finds each hand, its 21 landmarks and, with its own trained classifier, names one of 7 built-in gestures. (2) Our rule layer names 11 gestures, including the OK sign, pinch, stop and wave, from those landmarks (finger extension, fingertip distances, hand direction, and wrist movement over about a second for waving). The rule layer is not a trained classifier and has not been benchmarked, and neither one is sign-language recognition. The rule score is not a probability; Google's score is the model's own.";
const IMG_TYPES = ["image/jpeg", "image/png", "image/webp"], VID_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const MAX_IMG = 15 * 1024 * 1024, MAX_VID = 150 * 1024 * 1024;
const emptyStats = (): Stats => ({ frames: 0, totalMs: 0, started: performance.now() });
const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const saveBlob = (name: string, type: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
const summary = (h: HandResult) => ({ gesture: h.gesture, google: h.google ? { gesture: h.google.label, score: Math.round(h.google.score * 1000) / 1000 } : null, ruleScore: h.ruleScore, handDetection: Math.round(h.detection * 1000) / 1000, fingers: Object.fromEntries(Object.entries(h.analysis.fingers).map(([k, v]) => [k, v.state])), pinchDistance: Math.round(h.analysis.pinchDistance * 1000) / 1000, direction: h.direction, speed: Math.round(h.speed * 100) / 100 });
/** Some WebM files (browser recordings, some exports) report an unknown duration. Seeking far past the end makes the browser work it out. */
async function knownDuration(v: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(v.duration) && v.duration > 0) return v.duration;
  await new Promise<void>((res) => { const done = () => { v.removeEventListener("durationchange", chk); v.removeEventListener("timeupdate", chk); res(); }; const chk = () => { if (Number.isFinite(v.duration)) done(); }; v.addEventListener("durationchange", chk); v.addEventListener("timeupdate", chk); setTimeout(done, 6000); v.currentTime = 1e101; });
  const d = v.duration; v.currentTime = 0;
  if (!Number.isFinite(d) || d <= 0) throw new Error("This video does not say how long it is, so it cannot be analysed. Re-export it as MP4 or WebM with a duration.");
  return d;
}
const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

type Model = "loading" | "ready" | "error";

export default function GestureApp({ branding }: { branding: Branding }) {
  const [mode, setMode] = useState<Mode>("gestures"), [signTarget, setSignTarget] = useState<string | null>(null), [tab, setTab] = useState<Tab>("live"), [model, setModel] = useState<Model>("loading"), [modelErr, setModelErr] = useState(""), [target, setTarget] = useState<GestureId | null>(null);
  useEffect(() => { let on = true; loadHandModel().then(() => on && setModel("ready")).catch((e) => { if (on) { setModel("error"); setModelErr(errMsg(e)); } }); return () => { on = false; }; }, []);
  const tryGesture = (g: GestureId) => { setTarget(g); setMode("gestures"); setTab("live"); };
  const trySign = (id: string) => { setSignTarget(id); setMode("signs"); setTab("live"); };
  const runSample = (id: string) => { setTab("image"); setSampleReq({ id, n: Date.now() }); };
  const [sampleReq, setSampleReq] = useState<{ id: string; n: number } | null>(null);
  return (
    <DemoShell branding={branding} app="AI Gesture Recognition & Hand Movement Detection" project="Neo Forge Technology · Computer Vision" status={model === "ready" ? "Hand model ready" : model === "error" ? "Model failed to load" : "Loading hand model…"}
      back={{ href: "/portfolio/computer-vision", label: "Computer Vision portfolio", all: "← All CV demos" }} contact="/contact?division=computer-vision" badge="Computer Vision · prototype"
      footer="Prototype demonstration. Detection runs on your device with MediaPipe Gesture Recognizer (Apache-2.0); nothing you show the camera or upload leaves your browser. Our rule-based gesture labels are unbenchmarked.">
      <div className="mx-auto max-w-[1500px] space-y-4 p-3 sm:p-4">
        <div role="note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-[13px] leading-snug text-amber-100" data-testid="notice">{NOTICE}</div>
        {model === "error" && <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" data-testid="model-error">The hand model could not be loaded, so nothing can be detected. {modelErr}</div>}
        {model === "loading" && <p className="text-sm text-slate-400" role="status" data-testid="model-loading">Loading the hand and gesture model (about 8 MB, cached after the first visit)…</p>}
        <div role="radiogroup" aria-label="What to recognise" className="flex flex-wrap items-center gap-2" data-testid="mode-switch">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Recognise:</span>
          {([["gestures", "Hand gestures"], ["signs", "Signs (reference chart)"]] as const).map(([m, label]) => <button key={m} role="radio" aria-checked={mode === m} data-testid={`mode-${m}`} onClick={() => setMode(m)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${mode === m ? "border-blue-500 bg-blue-600 text-white" : "border-slate-600 text-slate-300 hover:border-blue-500"}`}>{label}</button>)}
        </div>
        {mode === "signs" && <div role="note" className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-[13px] leading-snug text-sky-100" data-testid="sign-notice">Sign mode compares each hand with the reference chart you supplied: letters A to Z, numbers 0 to 9 and 13 word signs. It matches <strong>hand shapes</strong> against one picture per sign. It does not read movement (J and Z are drawn in the air in real signing), facial expression or whole sentences, many signs share almost the same shape, and it is not an official or validated sign-language translator. The top three closest signs are always shown.</div>}
        <div role="tablist" aria-label="Demo mode" className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
          {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} data-testid={`tab-${t.id}`} onClick={() => setTab(t.id)} className={`rounded-md px-4 py-2 text-sm font-medium ${tab === t.id ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"}`}>{t.label}</button>)}
        </div>
        {tab === "live" && <LiveTab ready={model === "ready"} target={target} setTarget={setTarget} mode={mode} signTarget={signTarget} setSignTarget={setSignTarget} />}
        {tab === "image" && <ImageTab ready={model === "ready"} req={sampleReq} mode={mode} />}
        {tab === "video" && <VideoTab ready={model === "ready"} mode={mode} />}
        {tab === "library" && (mode === "signs" ? <SignChart onTry={trySign} /> : <LibraryTab onTry={tryGesture} onSample={runSample} />)}
      </div>
    </DemoShell>
  );
}

/* ---------------- Live camera ---------------- */
function LiveTab({ ready, target, setTarget, mode, signTarget, setSignTarget }: { ready: boolean; target: GestureId | null; setTarget: (g: GestureId | null) => void; mode: Mode; signTarget: string | null; setSignTarget: (id: string | null) => void }) {
  const modeRef = useRef(mode); modeRef.current = mode;
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), stream = useRef<MediaStream | null>(null), tracker = useRef(new HandTracker()), raf = useRef(0), paused = useRef(false), lastTime = useRef(-1), busy = useRef(false), started = useRef(0);
  const [facing, setFacing] = useState<"user" | "environment">("user"), [ratio, setRatio] = useState("16 / 9"), [state, setState] = useState<"off" | "starting" | "on" | "paused">("off"), [err, setErr] = useState(""), [frame, setFrame] = useState<FrameResult | null>(null), [history, setHistory] = useState<HistoryItem[]>([]), [stats, setStats] = useState<Stats>(emptyStats);
  const facingRef = useRef<"user" | "environment">("user"), acc = useRef<Stats>(emptyStats()), stable = useRef({ label: "", n: 0, shown: "" }), lastUi = useRef(0);

  const stop = useCallback(() => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; if (video.current) video.current.srcObject = null; canvas.current?.getContext("2d")?.clearRect(0, 0, canvas.current.width, canvas.current.height); setState("off"); }, []);
  useEffect(() => () => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((t) => t.stop()); }, []);

  const loop = useCallback(() => {
    raf.current = requestAnimationFrame(loop);
    const v = video.current, c = canvas.current;
    if (!v || !c || paused.current || busy.current || v.readyState < 2 || v.currentTime === lastTime.current) return;
    lastTime.current = v.currentTime; busy.current = true;
    if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
    detectVideoFrame(v, tracker.current, performance.now() - started.current).then((r) => {
      const vw = viewOf(r, modeRef.current); drawHands(c.getContext("2d")!, r.hands, c.width, c.height, facingRef.current === "user", modeRef.current === "signs" ? vw : undefined);
      acc.current.frames++; acc.current.totalMs += r.ms;
      const label = vw.labels[0] ?? "", s = stable.current;
      if (label === s.label) s.n++; else { s.label = label; s.n = 1; }
      if (s.n === 3 && label !== s.shown) { s.shown = label; if (label) setHistory((h) => [...h.slice(-30), { t: new Date().toLocaleTimeString(), label, score: vw.scores[0] }]); }
      const now = performance.now(); if (now - lastUi.current > 120) { lastUi.current = now; setFrame(r); setStats({ ...acc.current }); }
    }).catch((e) => setErr(errMsg(e))).finally(() => { busy.current = false; });
  }, []);

  const start = async (f: "user" | "environment" = facing) => {
    setErr(""); facingRef.current = f; setFacing(f);
    if (!navigator.mediaDevices?.getUserMedia) { setErr("This browser cannot open a camera here. Camera access needs a modern browser on a secure (https) page."); return; }
    setState("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: f }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      stream.current = s; const v = video.current!; v.srcObject = s; await v.play(); if (v.videoWidth) setRatio(`${v.videoWidth} / ${v.videoHeight}`);
      await startVideoSession(); tracker.current = new HandTracker(); acc.current = emptyStats(); stable.current = { label: "", n: 0, shown: "" }; started.current = performance.now(); lastTime.current = -1; paused.current = false;
      setHistory([]); setFrame(null); setState("on"); raf.current = requestAnimationFrame(loop);
    } catch (e) {
      const n = (e as DOMException)?.name; stop();
      setErr(n === "NotAllowedError" || n === "SecurityError" ? "Camera permission was denied. Allow camera access for this site in your browser, then press Start again." : n === "NotFoundError" || n === "OverconstrainedError" ? "No camera was found on this device." : n === "NotReadableError" ? "The camera is in use by another application." : `The camera could not be started: ${errMsg(e)}`);
    }
  };
  const switchCamera = async () => { const next = facing === "user" ? "environment" : "user"; stop(); await start(next); };
  const pause = () => { paused.current = !paused.current; if (paused.current) video.current?.pause(); else void video.current?.play(); setState(paused.current ? "paused" : "on"); };
  const reset = () => { tracker.current.reset(); acc.current = emptyStats(); stable.current = { label: "", n: 0, shown: "" }; setHistory([]); setFrame(null); setStats(emptyStats()); };
  const report = () => saveBlob("gesture-live-report.json", "application/json", JSON.stringify({ generator: "Neo Forge gesture demo", mode: "live-camera", generated: new Date().toISOString(), frames: stats.frames, avgMs: stats.frames ? stats.totalMs / stats.frames : null, history, lastFrame: frame?.hands.map(summary) ?? [] }, null, 2));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-3">
        <section className={CARD}>
          <div className="flex flex-wrap items-center gap-2">
            <button className={GO} disabled={!ready || state === "starting" || state === "on" || state === "paused"} onClick={() => void start()} data-testid="cam-start">{state === "starting" ? "Starting…" : "Start camera"}</button>
            <button className={BTN} disabled={state !== "on" && state !== "paused"} onClick={pause} data-testid="cam-pause">{state === "paused" ? "Resume" : "Pause"}</button>
            <button className={BTN} disabled={state === "off"} onClick={stop} data-testid="cam-stop">Stop</button>
            <button className={BTN} disabled={state === "off" || state === "starting"} onClick={() => void switchCamera()} data-testid="cam-switch" title="Switch between the front and the back camera on a phone">Switch camera ({facing === "user" ? "front" : "back"})</button>
            <button className={BTN} onClick={reset} data-testid="cam-reset">Reset</button>
            <button className={BTN} disabled={stats.frames === 0} onClick={report} data-testid="cam-report">Download report</button>
            {mode === "gestures" ? (
              <label className="ml-auto flex items-center gap-2 text-xs text-slate-300">Try a gesture:
                <select className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100" value={target ?? ""} onChange={(e) => setTarget((e.target.value || null) as GestureId | null)} data-testid="target-select">
                  <option value="">Any</option>{GESTURES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </label>
            ) : (
              <label className="ml-auto flex items-center gap-2 text-xs text-slate-300">Practise a sign:
                <select className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100" value={signTarget ?? ""} onChange={(e) => setSignTarget(e.target.value || null)} data-testid="sign-target-select">
                  <option value="">Any</option>{(["letter", "number", "word"] as const).map((g) => <optgroup key={g} label={g === "letter" ? "Letters" : g === "number" ? "Numbers" : "Words"}>{SIGN_FILE.signs.filter((x) => x.group === g).map((x) => <option key={x.id} value={x.id}>{signText(x)}</option>)}</optgroup>)}
                </select>
              </label>
            )}
          </div>
          {err && <p role="alert" className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200" data-testid="cam-error">{err}</p>}
          <div className="relative mx-auto mt-3 max-h-[75vh] overflow-hidden rounded-lg bg-black" style={{ aspectRatio: ratio }}>
            <video ref={video} playsInline muted className={`absolute inset-0 h-full w-full object-contain ${facing === "user" ? "-scale-x-100" : ""}`} data-testid="cam-video" />
            <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full object-contain" data-testid="cam-canvas" />
            {state === "off" && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-slate-400">{ready ? "Press Start camera, then show one or two hands to the camera. The picture stays on your device." : "Waiting for the hand model…"}</div>}
          </div>
          {mode === "signs" && signTarget && <SignHint def={SIGN_FILE.signs.find((x) => x.id === signTarget)} />}
          {mode === "gestures" && target && <p className="mt-2 text-sm text-slate-200" data-testid="target-hint">Try this: <strong>{GESTURE_NAME[target]}</strong>. {GESTURES.find((g) => g.id === target)?.how}</p>}
        </section>
      </div>
      <div className="space-y-3"><ResultsPanel frame={frame} history={history} stats={stats} target={target} mode={mode} signTarget={signTarget} /><PhonePanel /></div>
    </div>
  );
}

/** QR code that opens this same demo on a phone. Detection runs on the phone itself, so there is no pairing or server relay. */
function PhonePanel() {
  const [qr, setQr] = useState(""), [url, setUrl] = useState(""), [local, setLocal] = useState(false);
  useEffect(() => { const u = `${window.location.origin}${window.location.pathname}`; setUrl(u); setLocal(/^(localhost|127\.|192\.168\.|10\.)/.test(window.location.hostname)); import("qrcode").then((m) => m.default.toDataURL(u, { margin: 1, width: 240, errorCorrectionLevel: "M" })).then(setQr).catch(() => setQr("")); }, []);
  return (
    <section className={CARD} data-testid="phone-panel">
      <h2 className={H3}>Use it on your phone</h2>
      <div className="mt-3 flex items-start gap-3">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code that opens this demo on a phone" width={120} height={120} className="shrink-0 rounded border border-slate-700 bg-white p-1" data-testid="phone-qr" />
        ) : <div className="h-[120px] w-[120px] shrink-0 rounded border border-slate-700" />}
        <ol className="list-decimal space-y-1 pl-4 text-xs text-slate-300"><li>Scan the code with your phone camera.</li><li>Open the page and tap <strong>Start camera</strong>, allow the camera, and show your hand.</li><li>Use <strong>Switch camera</strong> for the back camera.</li></ol>
      </div>
      <p className="mt-2 break-all text-[11px] text-slate-500" data-testid="phone-url">{url}</p>
      <p className="mt-1 text-[11px] leading-snug text-slate-500">Everything runs on the phone itself: the picture never leaves it, and no pairing is needed. Phones need a secure (https) address to allow the camera{local ? "; this local address only works on the same network and without a camera on most phones, but the live website is https" : ""}.</p>
    </section>
  );
}

/* ---------------- Image ---------------- */
function ImageTab({ ready, req, mode }: { ready: boolean; req: { id: string; n: number } | null; mode: Mode }) {
  const modeRef = useRef(mode); modeRef.current = mode;
  const img = useRef<HTMLImageElement | null>(null), out = useRef<HTMLCanvasElement>(null);
  const [src, setSrc] = useState<{ url: string; name: string } | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [frame, setFrame] = useState<FrameResult | null>(null), [stats, setStats] = useState<Stats>(emptyStats()), [history, setHistory] = useState<HistoryItem[]>([]);
  const run = useCallback(async (url: string, name: string) => {
    setBusy(true); setErr(""); setFrame(null);
    try {
      const el = new Image(); el.decoding = "async"; el.src = url; await el.decode(); img.current = el; setSrc({ url, name });
      const r = await detectImage(el);
      setFrame(r); setStats((s) => ({ frames: s.frames + 1, totalMs: s.totalMs + r.ms, started: s.started }));
      const vw = viewOf(r, modeRef.current);
      setHistory((h) => [...h.slice(-30), ...(r.hands.length ? r.hands.map((x, i) => ({ t: name, label: vw.labels[i] ?? (modeRef.current === "signs" ? "No close reference sign" : "No recognised gesture"), score: vw.scores[i] ?? x.ruleScore })) : [{ t: name, label: "No hand found", score: 0 }])]);
    } catch (e) { setErr(`This image could not be processed: ${errMsg(e)}`); } finally { setBusy(false); }
  }, []);
  /** Draws the photo with the skeleton on top; runs again when the mode changes so the label follows the chosen mode */
  useEffect(() => {
    const el = img.current, c = out.current; if (!frame || !el || !c) return;
    c.width = el.naturalWidth; c.height = el.naturalHeight; const ctx = c.getContext("2d")!; ctx.drawImage(el, 0, 0);
    const layer = document.createElement("canvas"); layer.width = c.width; layer.height = c.height; drawHands(layer.getContext("2d")!, frame.hands, c.width, c.height, false, mode === "signs" ? viewOf(frame, mode) : undefined); ctx.drawImage(layer, 0, 0);
  }, [frame, mode]);
  const lastReq = useRef(0);
  useEffect(() => { if (ready && req && req.n !== lastReq.current) { lastReq.current = req.n; const s = GESTURE_SAMPLES.find((x) => x.id === req.id); if (s) void run(`/gesture/samples/${s.file}`, s.title); } }, [ready, req, run]);
  const onFile = (f: File) => {
    setErr("");
    if (!IMG_TYPES.includes(f.type)) { setErr("Use a JPG, PNG or WebP image."); return; }
    if (f.size > MAX_IMG) { setErr("That image is larger than 15 MB."); return; }
    void run(URL.createObjectURL(f), f.name);
  };
  const report = () => saveBlob("gesture-image-report.json", "application/json", JSON.stringify({ generator: "Neo Forge gesture demo", mode: "image", generated: new Date().toISOString(), image: src?.name, width: frame?.width, height: frame?.height, ms: frame?.ms, hands: frame?.hands.map(summary) ?? [] }, null, 2));
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className={CARD}>
        <h2 className={H3}>Image recognition</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className={`${BTN} cursor-pointer ${!ready || busy ? "pointer-events-none opacity-40" : ""}`}>Upload JPG, PNG or WebP<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" data-testid="image-input" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} /></label>
          <button className={BTN} disabled={!frame} onClick={report} data-testid="image-report">Download report</button>
          {busy && <span className="text-xs text-slate-400" role="status">Detecting…</span>}
        </div>
        <details className="mt-3 text-xs text-slate-300" open><summary className="cursor-pointer font-semibold text-slate-200">Sample photos</summary>
          <div className="mt-2 flex flex-wrap gap-2">{GESTURE_SAMPLES.map((s) => <button key={s.id} className={BTN} disabled={!ready || busy} onClick={() => void run(`/gesture/samples/${s.file}`, s.title)} data-testid={`sample-${s.id}`} title={s.note}>{s.title}</button>)}</div>
          <p className="mt-2 text-slate-400">{SAMPLE_SOURCE}</p>
        </details>
        {err && <p role="alert" className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200" data-testid="image-error">{err}</p>}
        {!src && !err && <p className="mt-6 rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">Upload a photo of a hand, or open a sample, to see the original and the detection side by side.</p>}
        <div className={`mt-4 grid gap-3 md:grid-cols-2 ${src ? "" : "hidden"}`}>
          <figure><figcaption className="mb-1 text-xs text-slate-400">Original</figcaption>
            {src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src.url} alt={`Original: ${src.name}`} className="w-full rounded-lg bg-black object-contain" data-testid="image-original" />
            )}
          </figure>
          <figure><figcaption className="mb-1 text-xs text-slate-400">Processed: boxes, 21 landmarks, skeleton</figcaption><canvas ref={out} className="w-full rounded-lg bg-black object-contain" data-testid="image-processed" aria-label="Processed image with hand landmarks" /></figure>
        </div>
      </section>
      <ResultsPanel frame={frame} history={history} stats={stats} mode={mode} />
    </div>
  );
}

/* ---------------- Video ---------------- */
interface Seg { gesture: string; start: number; end: number; frames: number; score: number }
function VideoTab({ ready, mode }: { ready: boolean; mode: Mode }) {
  const modeRef = useRef(mode); modeRef.current = mode;
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), tracker = useRef(new HandTracker()), raf = useRef(0), busy = useRef(false), lastT = useRef(-1), cancel = useRef(false), acc = useRef<Stats>(emptyStats());
  const [file, setFile] = useState<{ url: string; name: string } | null>(null), [err, setErr] = useState(""), [frame, setFrame] = useState<FrameResult | null>(null), [stats, setStats] = useState<Stats>(emptyStats()), [history, setHistory] = useState<HistoryItem[]>([]);
  const [progress, setProgress] = useState<number | null>(null), [segs, setSegs] = useState<Seg[] | null>(null), [analysed, setAnalysed] = useState<{ frames: number; duration: number; seconds: number } | null>(null);
  const prev = useRef({ label: "", n: 0, shown: "" });

  useEffect(() => () => { cancelAnimationFrame(raf.current); }, []);
  const onFile = (f: File) => {
    setErr(""); setSegs(null); setAnalysed(null);
    if (!VID_TYPES.includes(f.type)) { setErr("Use an MP4, MOV or WebM video."); return; }
    if (f.size > MAX_VID) { setErr("That video is larger than 150 MB."); return; }
    if (file) URL.revokeObjectURL(file.url); setFile({ url: URL.createObjectURL(f), name: f.name }); setFrame(null); setHistory([]); setStats(emptyStats()); acc.current = emptyStats();
  };
  const play = useCallback(() => {
    const step = () => {
      raf.current = requestAnimationFrame(step);
      const v = video.current, c = canvas.current;
      if (!v || !c || busy.current || v.paused || v.readyState < 2 || v.currentTime === lastT.current) return;
      lastT.current = v.currentTime; busy.current = true; if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
      detectVideoFrame(v, tracker.current, v.currentTime * 1000).then((r) => {
        const vw = viewOf(r, modeRef.current); drawHands(c.getContext("2d")!, r.hands, c.width, c.height, false, modeRef.current === "signs" ? vw : undefined); acc.current.frames++; acc.current.totalMs += r.ms; setFrame(r); setStats({ ...acc.current });
        const label = vw.labels[0] ?? "", s = prev.current; if (label === s.label) s.n++; else { s.label = label; s.n = 1; }
        if (s.n === 2 && label !== s.shown) { s.shown = label; if (label) setHistory((h) => [...h.slice(-30), { t: fmt(v.currentTime), label, score: vw.scores[0] }]); }
      }).catch((e) => setErr(errMsg(e))).finally(() => { busy.current = false; });
    };
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(step);
  }, []);
  const onPlay = async () => { await startVideoSession(); tracker.current = new HandTracker(); prev.current = { label: "", n: 0, shown: "" }; play(); };

  const analyse = async () => {
    const v = video.current; if (!v || !file) return;
    cancelAnimationFrame(raf.current); v.pause(); cancel.current = false; setErr(""); setProgress(0); setSegs(null);
    const stepS = 0.1, t0 = performance.now(), found: Seg[] = []; let open: Seg | null = null, n = 0;
    try {
      const dur = Math.min(await knownDuration(v), 120); await startVideoSession(); const tr = new HandTracker();
      for (let t = 0; t <= dur && !cancel.current; t += stepS) {
        await new Promise<void>((res, rej) => { const to = setTimeout(() => rej(new Error("The video did not seek in time.")), 8000); v.onseeked = () => { clearTimeout(to); res(); }; v.currentTime = t; });
        const r = await detectVideoFrame(v, tr, t * 1000); n++;
        const vw = viewOf(r, modeRef.current), label = vw.labels[0], score = vw.scores[0] ?? 0;
        if (label && open && open.gesture === label && t - open.end <= stepS * 2.5) { open.end = t; open.frames++; open.score = (open.score * (open.frames - 1) + score) / open.frames; }
        else { if (open) found.push(open); open = label ? { gesture: label, start: t, end: t, frames: 1, score } : null; }
        setProgress(Math.min(1, t / dur));
      }
      if (open) found.push(open);
      setSegs(found.filter((s) => s.frames >= 2)); setAnalysed({ frames: n, duration: dur, seconds: (performance.now() - t0) / 1000 });
    } catch (e) { setErr(`Analysis stopped: ${errMsg(e)}`); } finally { setProgress(null); v.onseeked = null; }
  };
  const csv = () => saveBlob("gesture-video-segments.csv", "text/csv", ["gesture,start_s,end_s,frames,mean_rule_score", ...(segs ?? []).map((s) => `${s.gesture},${s.start.toFixed(2)},${s.end.toFixed(2)},${s.frames},${s.score.toFixed(2)}`)].join("\n"));
  const json = () => saveBlob("gesture-video-report.json", "application/json", JSON.stringify({ generator: "Neo Forge gesture demo", mode: "video", generated: new Date().toISOString(), video: file?.name, analysed, sampledEverySeconds: 0.1, segments: segs }, null, 2));
  const timeline = useMemo(() => (segs && analysed ? segs : []), [segs, analysed]);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className={CARD}>
        <h2 className={H3}>Video recognition</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className={`${BTN} cursor-pointer ${!ready || progress !== null ? "pointer-events-none opacity-40" : ""}`}>Upload MP4, MOV or WebM<input type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" data-testid="video-input" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} /></label>
          <button className={GO} disabled={!ready || !file || progress !== null} onClick={analyse} data-testid="video-analyse">Analyse whole video</button>
          {progress !== null && <button className={BTN} onClick={() => { cancel.current = true; }} data-testid="video-cancel">Cancel</button>}
          <button className={BTN} disabled={!segs} onClick={csv} data-testid="video-csv">Download CSV</button>
          <button className={BTN} disabled={!segs} onClick={json} data-testid="video-json">Download JSON</button>
        </div>
        {err && <p role="alert" className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200" data-testid="video-error">{err}</p>}
        {progress !== null && <div className="mt-3" role="status"><div className="h-2 overflow-hidden rounded bg-slate-800"><div className="h-full bg-blue-500" style={{ width: `${Math.round(progress * 100)}%` }} /></div><p className="mt-1 text-xs text-slate-400" data-testid="video-progress">Analysing frame by frame… {Math.round(progress * 100)}%</p></div>}
        {!file && !err && <p className="mt-6 rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">Upload a short clip of a hand. Play it to watch live detection over the video, or analyse the whole clip for a timestamped list of gestures. No sample video is bundled (no suitable licensed clip was available), so use your own.</p>}
        <div className={`relative mt-4 overflow-hidden rounded-lg bg-black ${file ? "" : "hidden"}`}>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video ref={video} src={file?.url} controls playsInline muted preload="auto" className="block w-full" data-testid="video-el" onPlay={onPlay} onPause={() => cancelAnimationFrame(raf.current)} onEnded={() => cancelAnimationFrame(raf.current)} onError={() => setErr("This video could not be played by your browser. Try MP4 (H.264) or WebM.")} />
          <canvas ref={canvas} className="pointer-events-none absolute left-0 top-0 h-full w-full" style={{ bottom: 40 }} data-testid="video-canvas" />
        </div>
        {segs && analysed && (
          <div className="mt-4" data-testid="video-summary">
            <h3 className={H3}>Detection summary</h3>
            <p className="mt-1 text-xs text-slate-400">Sampled every 0.1 s: {analysed.frames} frames over {analysed.duration.toFixed(1)} s, analysed in {analysed.seconds.toFixed(1)} s. Segments shorter than two samples are dropped.</p>
            {timeline.length === 0 ? <p className="mt-2 text-sm text-slate-300" data-testid="video-none">No gesture was recognised in this clip.</p> : (
              <table className="mt-2 w-full text-left text-xs"><thead className="text-slate-400"><tr><th className="py-1">Gesture</th><th>From</th><th>To</th><th>Samples</th><th>Rule score</th></tr></thead>
                <tbody>{timeline.map((s, i) => <tr key={i} className="border-t border-slate-800 text-slate-200" data-testid="video-seg"><td className="py-1">{s.gesture}</td><td>{fmt(s.start)}</td><td>{fmt(s.end)}</td><td>{s.frames}</td><td>{Math.round(s.score * 100)}%</td></tr>)}</tbody></table>
            )}
          </div>
        )}
      </section>
      <ResultsPanel frame={frame} history={history} stats={stats} mode={mode} />
    </div>
  );
}

/** Shows the practice target: the sign, its group and any caveat */
function SignHint({ def }: { def?: SignDef }) {
  if (!def) return null;
  return <p className="mt-2 text-sm text-slate-200" data-testid="sign-hint">Practise: <strong>{signText(def)}</strong>. Copy the hand shape from the chart tab{def.hands.length === 2 ? " with both hands in view" : ""}; the panel tells you when it matches.{def.note ? ` ${def.note}` : ""}</p>;
}

/* ---------------- Gesture library ---------------- */
function LibraryTab({ onTry, onSample }: { onTry: (g: GestureId) => void; onSample: (id: string) => void }) {
  return (
    <section aria-label="Gesture library" data-testid="library">
      <p className="max-w-3xl text-sm text-slate-300">{GESTURES.length} gestures from our rule layer, plus the 7 built-in gestures of Google&apos;s trained classifier (listed below the cards). Each card explains the rule behind it. Choose <strong>Try with camera</strong> to practise it and see when it matches. A sample photo is bundled only where we have a licensed image that the demo genuinely recognises; otherwise use the camera or upload your own photo.</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {GESTURES.map((g, i) => {
          const sample = LIBRARY_SAMPLE[g.id], file = GESTURE_SAMPLES.find((s) => s.id === sample)?.file;
          return (
            <li key={g.id} className={CARD} data-testid="gesture-card">
              <div className="flex items-center justify-between"><span className="font-display text-xl font-semibold text-blue-400">{String(i + 1).padStart(2, "0")}</span>{g.dynamic && <span className="rounded-full border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-200">Needs movement</span>}</div>
              <h3 className="mt-2 text-lg font-semibold text-white">{g.name}</h3>
              <p className="mt-1 text-sm text-slate-300">{g.blurb}</p>
              {file ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/gesture/samples/${file}`} alt={`Sample photo for ${g.name}`} className="mt-3 h-36 w-full rounded-lg bg-black object-contain" loading="lazy" />
              ) : <p className="mt-3 rounded-lg border border-dashed border-slate-700 p-3 text-xs text-slate-400">{g.dynamic ? "Waving can only be recognised from movement, so it needs live camera or a video." : "No licensed sample photo is bundled for this gesture. Try it with your camera or upload your own photo."}</p>}
              <p className="mt-3 text-xs leading-snug text-slate-400"><span className="font-semibold text-slate-300">How it is recognised: </span>{g.how}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={GO} onClick={() => onTry(g.id)} data-testid={`try-${g.id}`}>Try with camera</button>
                {sample && <button className={BTN} onClick={() => onSample(sample)} data-testid={`run-${g.id}`}>Run on sample photo</button>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className={`${CARD} mt-6`} data-testid="google-seven">
        <h3 className={H3}>Google&apos;s 7 built-in gestures</h3>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">The trained classifier inside Google&apos;s Gesture Recognizer knows exactly these seven. In the demo its answer is shown beside ours for every hand, with a tick when the two agree. The other gestures here (OK sign, pinch, stop and wave) are not in Google&apos;s model.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {GOOGLE_GESTURES.map((g) => { const rule = (Object.entries(GOOGLE_EQUIVALENT).find(([, v]) => v === g.label)?.[0]) as GestureId | undefined; return (
            <li key={g.label} className="rounded-lg border border-slate-800 p-3 text-sm" data-testid="google-item"><p className="font-semibold text-white">{g.name}</p><p className="mt-0.5 font-mono text-[11px] text-slate-500">{g.label}</p>{rule && <button className={`${BTN} mt-2`} onClick={() => onTry(rule)}>Try with camera</button>}</li>); })}
        </ul>
      </div>
    </section>
  );
}
