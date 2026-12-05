"use client";
import { useMemo, useState } from "react";
import type { Branding } from "@/lib/types";
import { CLASSES, DEFAULT_POLICY, TEAM, MESSAGES, baseTraining, decide, draft, evaluate, extract, NaiveBayes, type Cls, type Message, type Policy } from "@/lib/aiapps/triage";
import PcShell, { Badge, BTN, CARD, GO, H3, INPUT } from "@/components/pc/PcShell";

type Status = "new" | "queued" | "approved" | "auto" | "rejected";
interface Row extends Message { status: Status; label?: Cls; known?: Cls; corrected?: boolean; reply?: string }
const inbox = (): Row[] => MESSAGES.filter((m) => m.split === "test").map((m) => ({ id: m.id, from: m.from, subject: m.subject, body: m.body, known: m.label, status: "new" as Status }));
const COLOR: Record<Status, string> = { new: "text-slate-400", queued: "text-amber-300", approved: "text-green-300", auto: "text-blue-300", rejected: "text-red-300" };
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;

export default function TriageApp({ branding }: { branding: Branding }) {
  const [extra, setExtra] = useState<{ text: string; label: Cls; id?: string }[]>([]), [rows, setRows] = useState<Row[]>(inbox), [sel, setSel] = useState<string | null>(null), [policy, setPolicy] = useState<Policy>(DEFAULT_POLICY), [log, setLog] = useState<{ t: string; m: string }[]>([]);
  const [subject, setSubject] = useState(""), [body, setBody] = useState("");
  const model = useMemo(() => new NaiveBayes().train([...baseTraining(), ...extra]), [extra]);
  const baseline = useMemo(() => evaluate(new NaiveBayes().train(baseTraining())), []);
  const corrected = useMemo(() => new Set(extra.map((e) => e.id).filter(Boolean) as string[]), [extra]);
  const ev = useMemo(() => evaluate(model, corrected), [model, corrected]);
  const note = (m: string) => setLog((l) => [{ t: new Date().toLocaleTimeString(), m }, ...l].slice(0, 200));
  const analyse = (r: Row) => { const text = `${r.subject} ${r.body}`, p = model.predict(text), label = r.label ?? p.label, f = extract(text), d = decide(label, p.confidence, f, policy); return { p, f, d, label, draft: draft(r, label, f) }; };
  const cur = rows.find((r) => r.id === sel) ?? null, a = cur ? analyse(cur) : null;
  const set = (id: string, patch: Partial<Row>) => setRows((x) => x.map((r) => r.id === id ? { ...r, ...patch } : r));
  const process = () => { let auto = 0, queued = 0; setRows((x) => x.map((r) => { if (r.status !== "new") return r; const an = analyse(r); if (an.d.auto) { auto++; return { ...r, label: an.label, status: "auto" as Status, reply: an.draft }; } queued++; return { ...r, label: an.label, status: "queued" as Status }; })); setTimeout(() => note(`Processed the inbox: ${auto} handled automatically, ${queued} sent to the approval queue.`), 0); };
  const approve = (r: Row, an: NonNullable<typeof a>) => { set(r.id, { status: "approved", label: an.label, reply: r.reply ?? an.draft }); note(`Approved "${r.subject}" as ${an.label} for ${TEAM[an.label]}.`); };
  const correct = (r: Row, label: Cls) => { set(r.id, { label, corrected: true }); setExtra((e) => [...e.filter((x) => x.id !== r.id), { text: `${r.subject} ${r.body}`, label, id: r.id }]); note(`Corrected "${r.subject}" to ${label}; the model was retrained with this example.`); };
  const addMessage = () => { if (body.trim().split(/\s+/).length < 4) return; const id = `u${Date.now()}`; setRows((x) => [{ id, from: "you@example.com", subject: subject.trim() || "New message", body: body.trim(), status: "new" }, ...x]); setSel(id); setSubject(""); setBody(""); };
  const counts = (s: Status) => rows.filter((r) => r.status === s).length, queue = rows.filter((r) => r.status === "queued");
  return (
    <PcShell branding={branding} title="AI Request Triage Agent With Approvals" project={`${rows.length} messages`} status="Ready"
      notice="Sample data: every message here is fictional. The classifier is a classic statistical model (naive Bayes) trained in your browser on 40 labelled examples and measured on 20 held-out messages; with so little training data it makes mistakes, which is exactly why a person approves what matters. Extraction uses fixed rules. This is not a language model and nothing is emailed: drafted replies stay on this page."
      footer="Working: training and evaluation in the browser, classification with probabilities and the words behind them, field extraction, drafted replies, an approval policy, an approval queue, corrections that retrain the model, an audit log. Not implemented: real inboxes, sending email, language-model replies, learning across sessions."
      actions={<Badge ok={null}>No language model</Badge>}>
      <div className="grid gap-3 xl:grid-cols-[340px_minmax(0,1fr)_360px]">
        <aside className="space-y-3">
          <section className={CARD}><div className="flex items-center justify-between"><h2 className={H3}>Inbox</h2><button className={GO} onClick={process} disabled={!counts("new")} data-testid="process">Process inbox ({counts("new")})</button></div>
            <ul className="mt-2 max-h-[22rem] space-y-1 overflow-auto text-xs" data-testid="inbox">{rows.map((r) => <li key={r.id}><button onClick={() => setSel(r.id)} data-testid="msg" className={`w-full rounded border px-2 py-1.5 text-left ${r.id === sel ? "border-blue-500 bg-slate-800" : "border-slate-800 hover:border-slate-600"}`}><span className="block truncate text-slate-200">{r.subject}</span><span className="flex justify-between text-[10px]"><span className={COLOR[r.status]} data-testid="status">{r.status === "auto" ? "handled automatically" : r.status}</span>{r.label && <span className="text-slate-400">{r.label}</span>}</span></button></li>)}</ul>
            <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Add your own message</summary><input className={`${INPUT} mt-2 w-full`} placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" /><textarea className={`${INPUT} mt-2 w-full`} rows={4} placeholder="Message text" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" data-testid="new-body" /><button className={`${BTN} mt-2`} onClick={addMessage} data-testid="add">Add to inbox</button></details>
            <button className={`${BTN} mt-2`} onClick={() => { setRows(inbox()); setSel(null); note("Inbox reset."); }} data-testid="reset">Reset inbox</button></section>
          <section className={CARD}><h2 className={H3}>Approval policy</h2>
            <label className="mt-2 block text-xs text-slate-300">Automatic only above <b data-testid="thr">{pct(policy.autoThreshold)}</b> confidence<input type="range" min={0.5} max={1} step={0.01} value={policy.autoThreshold} onChange={(e) => setPolicy({ ...policy, autoThreshold: Number(e.target.value) })} className="w-full accent-blue-500" data-testid="threshold" /></label>
            <p className="mt-2 text-xs text-slate-400">Never automatic for:</p><div className="mt-1 flex flex-wrap gap-2">{CLASSES.map((c) => <label key={c} className="flex items-center gap-1 text-xs text-slate-300"><input type="checkbox" checked={policy.neverAuto.includes(c)} onChange={(e) => setPolicy({ ...policy, neverAuto: e.target.checked ? [...policy.neverAuto, c] : policy.neverAuto.filter((x) => x !== c) })} data-testid={`never-${c}`} />{c}</label>)}</div>
            <p className="mt-2 text-[11px] text-slate-500">Urgent messages always go to a person.</p></section>
        </aside>
        <section className="space-y-3" aria-label="Message analysis">
          {!cur || !a ? <div className={CARD}><p className="text-sm text-slate-400" data-testid="pick">Select a message, or press “Process inbox” to sort them all.</p></div> : (<>
            <div className={CARD} data-testid="detail"><h2 className="text-base font-semibold text-slate-100">{cur.subject}</h2><p className="text-[11px] text-slate-500">From {cur.from}</p><p className="mt-2 whitespace-pre-line text-sm text-slate-300">{cur.body}</p></div>
            <div className={CARD}><h2 className={H3}>What the model sees</h2>
              <p className="mt-2 text-sm text-slate-100">Category: <b data-testid="cls">{a.label}</b> <span className="text-slate-400">({pct(a.p.confidence)} confidence) → {TEAM[a.label]}</span></p>
              <ul className="mt-2 space-y-1">{CLASSES.map((c) => <li key={c} className="flex items-center gap-2 text-[11px]"><span className="w-20 text-slate-400">{c}</span><span className="h-1.5 flex-1 rounded bg-slate-800"><span className="block h-1.5 rounded bg-blue-500" style={{ width: pct(a.p.probs[c]) }} /></span><span className="w-9 text-right tabular-nums text-slate-300">{pct(a.p.probs[c])}</span></li>)}</ul>
              {a.p.why.length > 0 && <p className="mt-2 text-[11px] text-slate-400">Words that pushed toward “{a.p.label}”: {a.p.why.join(", ")}</p>}
              <dl className="mt-3 grid grid-cols-[110px_1fr] gap-y-1 text-xs" data-testid="fields"><dt className="text-slate-400">References</dt><dd>{a.f.orders.join(", ") || "none found"}</dd><dt className="text-slate-400">Amounts</dt><dd>{a.f.amounts.join(", ") || "none found"}</dd><dt className="text-slate-400">Dates</dt><dd>{a.f.dates.join(", ") || "none found"}</dd><dt className="text-slate-400">Emails in text</dt><dd>{a.f.emails.join(", ") || "none found"}</dd><dt className="text-slate-400">Urgent</dt><dd>{a.f.urgent ? "yes" : "no"}</dd></dl>
              <p className={`mt-3 rounded border px-3 py-2 text-xs ${a.d.auto ? "border-blue-500/40 bg-blue-500/10 text-blue-100" : "border-amber-500/40 bg-amber-500/10 text-amber-100"}`} data-testid="policy">{a.d.auto ? "May run automatically: " : "Needs approval: "}{a.d.reason}</p></div>
            <div className={CARD}><h2 className={H3}>Drafted reply (not sent)</h2><textarea className={`${INPUT} mt-2 w-full`} rows={6} value={cur.reply ?? a.draft} onChange={(e) => set(cur.id, { reply: e.target.value })} aria-label="Drafted reply" data-testid="draft" />
              <div className="mt-3 flex flex-wrap items-center gap-2"><button className={GO} onClick={() => approve(cur, a)} disabled={cur.status === "approved"} data-testid="approve">Approve</button><button className={BTN} onClick={() => { set(cur.id, { status: "rejected" }); note(`Rejected "${cur.subject}".`); }} data-testid="reject">Reject</button>
                <label className="ml-2 flex items-center gap-1 text-xs text-slate-300">Wrong category? <select className={INPUT} value="" onChange={(e) => e.target.value && correct(cur, e.target.value as Cls)} aria-label="Correct the category" data-testid="correct"><option value="">Correct it…</option>{CLASSES.filter((c) => c !== a.label).map((c) => <option key={c} value={c}>{c}</option>)}</select></label></div>
              {cur.known && <p className="mt-2 text-[11px] text-slate-500">For this sample message the true label is “{cur.known}”{cur.known === a.p.label ? ", which the model predicted." : ", which the model did not predict."}</p>}</div></>)}
        </section>
        <aside className="space-y-3">
          <section className={CARD}><h2 className={H3}>Queue</h2><dl className="mt-2 grid grid-cols-2 gap-y-1 text-xs"><dt className="text-slate-400">Waiting for approval</dt><dd data-testid="n-queued">{counts("queued")}</dd><dt className="text-slate-400">Handled automatically</dt><dd data-testid="n-auto">{counts("auto")}</dd><dt className="text-slate-400">Approved by a person</dt><dd data-testid="n-approved">{counts("approved")}</dd><dt className="text-slate-400">Rejected</dt><dd>{counts("rejected")}</dd></dl>
            {queue.length > 0 && <ul className="mt-2 space-y-1 text-[11px]">{queue.slice(0, 6).map((r) => <li key={r.id}><button className="text-left text-amber-200 underline" onClick={() => setSel(r.id)}>{r.subject}</button></li>)}</ul>}</section>
          <section className={CARD} data-testid="metrics"><h2 className={H3}>How good is the classifier?</h2>
            <p className="mt-2 text-sm text-slate-100">Held-out accuracy <b data-testid="acc">{pct(ev.accuracy)}</b> on {ev.n} messages it was not trained on{corrected.size ? ` (excluding ${corrected.size} you corrected)` : ""}.</p><p className="text-[11px] text-slate-500">Before any correction: {pct(baseline.accuracy)} on {baseline.n}. Trained on {40 + extra.length} examples.</p>
            <table className="mt-2 w-full text-left text-[11px]"><thead className="text-slate-500"><tr><th>Category</th><th>Precision</th><th>Recall</th></tr></thead><tbody>{ev.per.map((p) => <tr key={p.cls} className="border-t border-slate-800"><td className="py-0.5 text-slate-300">{p.cls}</td><td>{pct(p.precision)}</td><td>{pct(p.recall)}</td></tr>)}</tbody></table></section>
          <section className={CARD}><h2 className={H3}>Audit log</h2><ol className="mt-2 max-h-56 space-y-1 overflow-auto text-[11px] text-slate-300" data-testid="audit">{log.length === 0 && <li className="text-slate-500">Nothing yet.</li>}{log.map((l, i) => <li key={i}><span className="text-slate-500">{l.t}</span> {l.m}</li>)}</ol></section>
        </aside>
      </div>
    </PcShell>
  );
}
