"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Branding } from "@/lib/types";
import { answer, itemsOf, siteEntries, TESTS, THRESHOLDS, type Entry, type Reply } from "@/lib/aiapps/faq";
import { Index } from "@/lib/aiapps/retrieval";
import PcShell, { Badge, BTN, CARD, GO, H3, INPUT } from "@/components/pc/PcShell";

interface Msg { id: number; from: "user" | "bot"; text: string; reply?: Reply; rating?: "up" | "down" }
const SUGGESTED = ["How does a project start?", "Who owns the software you build?", "What do your price ranges look like?", "Can the software run on our own servers?", "Can an AI agent make mistakes?", "What is the weather in Paris tomorrow?"];

export default function ChatbotApp({ branding }: { branding: Branding }) {
  const base = useMemo(() => siteEntries(), []);
  const [custom, setCustom] = useState<Entry[]>([]), [off, setOff] = useState<Set<string>>(new Set()), [index, setIndex] = useState<Index | null>(null), [error, setError] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]), [input, setInput] = useState(""), [rules, setRules] = useState({ ...THRESHOLDS }), [filter, setFilter] = useState(""), [newQ, setNewQ] = useState(""), [newA, setNewA] = useState("");
  const [test, setTest] = useState<{ ok: number; n: number; rows: { q: string; expect: string; got: string; pass: boolean }[] } | null>(null), [sel, setSel] = useState<number | null>(null);
  const log = useRef<HTMLDivElement>(null), nextId = useRef(1);
  const entries = useMemo(() => [...custom, ...base].filter((e) => !off.has(e.id)), [custom, base, off]);

  useEffect(() => { let dead = false; setIndex(null); Index.build(itemsOf(entries)).then((i) => { if (!dead) setIndex(i); }).catch((e) => !dead && setError(e instanceof Error ? e.message : "Could not load the word vectors.")); return () => { dead = true; }; }, [entries]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs]);

  const ask = (q: string) => {
    q = q.trim(); if (!q || !index) return; const r = answer(index, entries, q, rules);
    const bot = r.answered ? r.entry!.a : "I can't answer that from the approved content, so I would rather not guess. A person can help you: use the button below to contact the team.";
    setMsgs((m) => [...m, { id: nextId.current++, from: "user", text: q }, { id: nextId.current++, from: "bot", text: bot, reply: r }]); setInput(""); setSel(null);
  };
  const runTest = () => { if (!index) return; const rows = TESTS.map((t) => { const r = answer(index, entries, t.q, rules), pass = (t.expect === "answer") === r.answered && (!t.entry || !r.answered || t.entry.some((x) => r.entry!.q.includes(x) || r.entry!.a.includes(x))); return { q: t.q, expect: t.expect, got: r.answered ? `answered: ${r.entry!.q}` : "handover", pass }; }); setTest({ ok: rows.filter((x) => x.pass).length, n: rows.length, rows }); };
  const addEntry = () => { if (newQ.trim().length < 5 || newA.trim().length < 5) return; setCustom((c) => [{ id: `custom-${Date.now()}`, q: newQ.trim(), a: newA.trim(), source: "Added by you" }, ...c]); setNewQ(""); setNewA(""); };
  const download = () => { const b = new Blob([JSON.stringify(msgs.map((m) => ({ from: m.from, text: m.text, answered: m.reply?.answered, source: m.reply?.entry?.source, confidence: m.reply?.confidence, rating: m.rating })), null, 2)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "chatbot-conversation.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  const shown = entries.filter((e) => !filter || `${e.q} ${e.a}`.toLowerCase().includes(filter.toLowerCase())).slice(0, 40), stats = { answered: msgs.filter((m) => m.reply?.answered).length, handover: msgs.filter((m) => m.reply && !m.reply.answered).length, up: msgs.filter((m) => m.rating === "up").length, down: msgs.filter((m) => m.rating === "down").length };
  const selMsg = msgs.find((m) => m.id === sel)?.reply ?? [...msgs].reverse().find((m) => m.reply)?.reply;

  return (
    <PcShell branding={branding} title="AI Chatbot Over Approved Content" project={`${entries.length} approved entries`} status={index ? "Ready" : error ? "Error" : "Loading word vectors…"}
      notice="This chatbot does not write text and is not a language model. It finds the closest entry in a list of approved answers (here: this website's own published FAQs, service-page questions and pricing) and shows it word for word, with its source. If nothing is close enough, it hands over to a person instead of guessing. The built-in test set was used when tuning the settings, so its score is optimistic."
      footer="Working: retrieval with pre-trained word vectors, keyword scoring and title matching; source and confidence on every answer; handover; custom entries; adjustable rules; a measured test; ratings; conversation download. Not implemented: text generation, memory of earlier turns, live handover to a human, multi-language."
      actions={<Badge ok={null}>No language model</Badge>}>
      {error && <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200" data-testid="error">{error}</div>}
      <div className="grid gap-3 xl:grid-cols-[320px_minmax(0,1fr)_340px]">
        <aside className="space-y-3">
          <section className={CARD}><h2 className={H3}>Approved content</h2>
            <input className={`${INPUT} mt-2 w-full`} placeholder="Filter entries" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter entries" data-testid="filter" />
            <p className="mt-1 text-[11px] text-slate-500" data-testid="entry-count">{entries.length} active of {custom.length + base.length}</p>
            <ul className="mt-2 max-h-64 space-y-1 overflow-auto text-xs" data-testid="entries">{shown.map((e) => <li key={e.id} className="flex items-start gap-2"><input type="checkbox" checked aria-label={`Use entry: ${e.q}`} onChange={() => setOff((s) => new Set(s).add(e.id))} className="mt-0.5" /><span className="text-slate-300">{e.q}<span className="block text-[10px] text-slate-500">{e.source}</span></span></li>)}</ul>
            {off.size > 0 && <button className={`${BTN} mt-2`} onClick={() => setOff(new Set())} data-testid="restore">Switch {off.size} entr{off.size === 1 ? "y" : "ies"} back on</button>}
          </section>
          <section className={CARD}><h2 className={H3}>Add an entry</h2>
            <input className={`${INPUT} mt-2 w-full`} placeholder="Question" value={newQ} onChange={(e) => setNewQ(e.target.value)} aria-label="New question" data-testid="new-q" />
            <textarea className={`${INPUT} mt-2 w-full`} rows={3} placeholder="Approved answer" value={newA} onChange={(e) => setNewA(e.target.value)} aria-label="New answer" data-testid="new-a" />
            <button className={`${BTN} mt-2`} onClick={addEntry} data-testid="add-entry">Add to approved content</button></section>
          <section className={CARD}><h2 className={H3}>Confidence rule</h2>
            <label className="mt-2 block text-xs text-slate-300">Minimum similarity: <b data-testid="sim-val">{rules.similarity.toFixed(2)}</b><input type="range" min={0.3} max={0.95} step={0.01} value={rules.similarity} onChange={(e) => setRules({ ...rules, similarity: Number(e.target.value) })} className="w-full accent-blue-500" data-testid="sim" /></label>
            <label className="mt-2 block text-xs text-slate-300">Minimum shared key words: <b>{rules.minShared}</b><input type="range" min={0} max={4} step={1} value={rules.minShared} onChange={(e) => setRules({ ...rules, minShared: Number(e.target.value) })} className="w-full accent-blue-500" /></label>
            <p className="mt-2 text-[11px] text-slate-500">Higher values make the bot hand over more often; lower values make it answer more questions, with more wrong answers.</p></section>
        </aside>
        <section className="space-y-2" aria-label="Conversation">
          <div className={`${CARD} flex min-h-[420px] flex-col`}>
            <div ref={log} className="flex-1 space-y-3 overflow-auto" style={{ maxHeight: 460 }} data-testid="log" aria-live="polite">
              {msgs.length === 0 && <p className="text-sm text-slate-400" data-testid="empty">Ask a question about our services, process, pricing or ownership. Try the suggestions below, including one that is out of scope.</p>}
              {msgs.map((m) => m.from === "user" ? <div key={m.id} className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-blue-600 px-3.5 py-2 text-sm text-white" data-testid="user-msg">{m.text}</div> : (
                <div key={m.id} className="max-w-[88%]" data-testid="bot-msg" data-answered={m.reply?.answered ? "yes" : "no"}>
                  <div className={`rounded-2xl rounded-bl-sm border px-3.5 py-2 text-sm ${m.reply?.answered ? "border-slate-700 bg-slate-800 text-slate-100" : "border-amber-500/40 bg-amber-500/10 text-amber-100"}`}>{m.text}
                    {m.reply?.answered && m.reply.entry && <p className="mt-2 text-[11px] text-slate-400">Source: {m.reply.entry.link ? <Link className="text-blue-300 underline" href={m.reply.entry.link}>{m.reply.entry.source}</Link> : m.reply.entry.source}</p>}
                    {!m.reply?.answered && <p className="mt-2"><Link href="/contact?division=ai-development#inquiry" className="rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-slate-900" data-testid="handover">Contact the team</Link></p>}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400"><span data-testid="conf">{m.reply?.answered ? "Answered" : "Handover"} · similarity {m.reply?.confidence.toFixed(2)}</span>
                    <button className="underline" onClick={() => setSel(m.id)} data-testid="why">Why this answer?</button>
                    <button aria-label="Helpful" onClick={() => setMsgs((x) => x.map((y) => y.id === m.id ? { ...y, rating: "up" } : y))} className={m.rating === "up" ? "text-green-400" : ""} data-testid="up">👍</button><button aria-label="Not helpful" onClick={() => setMsgs((x) => x.map((y) => y.id === m.id ? { ...y, rating: "down" } : y))} className={m.rating === "down" ? "text-red-400" : ""} data-testid="down">👎</button></div>
                </div>))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{SUGGESTED.map((s) => <button key={s} className="rounded-full border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:border-blue-500" onClick={() => ask(s)} disabled={!index} data-testid="suggestion">{s}</button>)}</div>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(input); }}><input className={`${INPUT} flex-1`} value={input} onChange={(e) => setInput(e.target.value)} placeholder={index ? "Type your question" : "Loading…"} maxLength={300} aria-label="Your question" data-testid="input" disabled={!index} /><button className={GO} type="submit" disabled={!index || !input.trim()} data-testid="send">Send</button></form>
          </div>
          <div className="flex flex-wrap gap-2"><button className={BTN} onClick={() => { setMsgs([]); setSel(null); }} data-testid="clear">Clear conversation</button><button className={BTN} onClick={download} disabled={!msgs.length} data-testid="download">Download conversation (JSON)</button></div>
        </section>
        <aside className="space-y-3">
          <section className={CARD} data-testid="details"><h2 className={H3}>How the last answer was chosen</h2>
            {selMsg ? <dl className="mt-2 grid grid-cols-[110px_1fr] gap-y-1 text-xs"><dt className="text-slate-400">Result</dt><dd data-testid="d-result">{selMsg.answered ? "Answered from approved content" : "Handover to a person"}</dd><dt className="text-slate-400">Similarity</dt><dd>{selMsg.confidence.toFixed(2)} (needs {rules.similarity.toFixed(2)})</dd><dt className="text-slate-400">Shared key words</dt><dd>{selMsg.shared}</dd><dt className="text-slate-400">Reason</dt><dd>{selMsg.reason}</dd>
              {selMsg.alternatives.length > 0 && <><dt className="text-slate-400">Next closest</dt><dd>{selMsg.alternatives.map((a) => a.q).join(" · ")}</dd></>}</dl> : <p className="mt-2 text-xs text-slate-500">Ask a question to see how it was matched.</p>}</section>
          <section className={CARD}><h2 className={H3}>This conversation</h2><dl className="mt-2 grid grid-cols-2 gap-y-1 text-xs"><dt className="text-slate-400">Answered</dt><dd data-testid="s-answered">{stats.answered}</dd><dt className="text-slate-400">Handed over</dt><dd data-testid="s-handover">{stats.handover}</dd><dt className="text-slate-400">Rated helpful</dt><dd>{stats.up}</dd><dt className="text-slate-400">Rated not helpful</dt><dd>{stats.down}</dd></dl></section>
          <section className={CARD}><h2 className={H3}>Test the bot</h2><p className="mt-2 text-[11px] text-slate-400">{TESTS.length} questions: {TESTS.filter((t) => t.expect === "answer").length} that approved content answers and {TESTS.filter((t) => t.expect === "handover").length} that it should hand over.</p>
            <button className={`${GO} mt-2`} onClick={runTest} disabled={!index} data-testid="run-test">Run test</button>
            {test && <div data-testid="test-result" className="mt-3"><p className="text-sm text-slate-100"><b data-testid="test-score">{test.ok} of {test.n}</b> behaved as expected with the current content and rules.</p>
              <ul className="mt-2 space-y-1 text-[11px]">{test.rows.filter((r) => !r.pass).map((r) => <li key={r.q} className="text-amber-300">✗ {r.q} → {r.got}</li>)}{test.rows.every((r) => r.pass) && <li className="text-green-300">All questions behaved as expected.</li>}</ul></div>}</section>
        </aside>
      </div>
    </PcShell>
  );
}
