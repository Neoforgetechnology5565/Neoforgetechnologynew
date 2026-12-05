"use client";
import { useEffect, useRef, useState } from "react";
import type { Branding } from "@/lib/types";
import { ask, buildIndex, QA_TESTS, QA_THRESHOLDS, SAMPLE_DOCS, type Answer, type Doc } from "@/lib/aiapps/qa";
import type { Index } from "@/lib/aiapps/retrieval";
import { content, stem } from "@/lib/aiapps/retrieval";
import PcShell, { Badge, BTN, CARD, GO, H3, INPUT } from "@/components/pc/PcShell";

const EXAMPLES = ["What time does the workshop open?", "How many days of annual leave do employees get?", "Where is the assembly point in an emergency?", "What is the speed limit for vehicles on site?", "What salary does a machinist earn?"];
function Mark({ text, words }: { text: string; words: Set<string> }) { return <>{text.split(/(\s+)/).map((w, i) => words.has(stem(w.toLowerCase().replace(/[^a-z0-9'-]/g, ""))) && w.trim() ? <mark key={i} className="rounded bg-yellow-400/30 px-0.5 text-yellow-100">{w}</mark> : <span key={i}>{w}</span>)}</>; }

export default function QaApp({ branding }: { branding: Branding }) {
  const [docs, setDocs] = useState<Doc[]>(SAMPLE_DOCS), [index, setIndex] = useState<Index | null>(null), [error, setError] = useState(""), [q, setQ] = useState(""), [ans, setAns] = useState<Answer | null>(null), [asked, setAsked] = useState("");
  const [rules, setRules] = useState({ ...QA_THRESHOLDS }), [title, setTitle] = useState(""), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const [test, setTest] = useState<{ ok: number; n: number; rows: { q: string; expect: string; pass: boolean; got: string }[] } | null>(null), file = useRef<HTMLInputElement>(null);
  useEffect(() => { let dead = false; setIndex(null); if (!docs.length) return; buildIndex(docs).then((r) => { if (!dead) setIndex(r.index); }).catch((e) => !dead && setError(e instanceof Error ? e.message : "Could not load the word vectors.")); return () => { dead = true; }; }, [docs]);
  const go = (question: string) => { if (!index || !question.trim()) return; setAsked(question.trim()); setAns(ask(index, question, rules)); };
  const addText = (name: string, body: string) => { if (body.trim().split(/\s+/).length < 8) return setError("Add at least a few sentences of text."); setError(""); setDocs((d) => [...d, { id: `u${Date.now()}`, name: name.trim().slice(0, 80) || "Pasted text", text: body.slice(0, 200000) }]); };
  const upload = async (f: File) => {
    setBusy(true); setError("");
    try {
      if (f.size > 15e6) throw new Error("The file is larger than 15 MB.");
      const head = new Uint8Array(await f.slice(0, 5).arrayBuffer());
      if (new TextDecoder().decode(head) === "%PDF-") { const { openPdf, pageText } = await import("@/lib/ml/browser/pdf"); const doc = await openPdf(await f.arrayBuffer(), 60), parts: string[] = []; for (let i = 1; i <= doc.numPages; i++) parts.push(await pageText(doc, i)); const body = parts.join("\n\n"); if (body.trim().length < 20) throw new Error("This PDF has no text layer (it is probably a scan). This demo does not run OCR."); addText(f.name, body); }
      else { if (head.includes(0)) throw new Error("Unsupported file type. Add a text file, Markdown file or text-layer PDF."); addText(f.name, await f.text()); }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not read the file."); } finally { setBusy(false); if (file.current) file.current.value = ""; }
  };
  const runTest = async () => { const { index: ix } = await buildIndex(SAMPLE_DOCS), rows = QA_TESTS.map((t) => { const a = ask(ix, t.q, rules), pass = t.expect === "answer" ? a.answered && a.quotes.some((c) => c.sentence.includes(t.contains!)) : !a.answered; return { q: t.q, expect: t.expect, pass, got: a.answered ? `“${a.quotes[0].sentence.slice(0, 60)}…”` : "no answer" }; }); setTest({ ok: rows.filter((r) => r.pass).length, n: rows.length, rows }); };
  const words = new Set(content(asked).map(stem));
  return (
    <PcShell branding={branding} title="Document Q&A With Sources" project={`${docs.length} document(s)`} status={index ? "Ready" : error ? "Error" : docs.length ? "Loading word vectors…" : "No documents"}
      notice="Extractive question answering: the demo finds the passages and sentences of your documents that best match the question and quotes them with their source. It does not write new text and is not a language model. If no sentence is close enough it says so. The two bundled documents are fictional. The built-in test was used while tuning the settings, so its score is optimistic."
      footer="Working: passage retrieval (word vectors + keyword scoring), sentence-level quoting with document and passage, abstention with a reason, visible scores and thresholds, text and text-layer PDF upload, a measured test. Not implemented: scanned documents (OCR), answer generation, combining facts across sentences, tables."
      actions={<Badge ok={null}>No language model</Badge>}>
      {error && <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200" data-testid="error">{error}</div>}
      <div className="grid gap-3 xl:grid-cols-[320px_minmax(0,1fr)_360px]">
        <aside className="space-y-3">
          <section className={CARD}><h2 className={H3}>Documents</h2>
            <ul className="mt-2 space-y-1 text-xs" data-testid="docs">{docs.map((d) => <li key={d.id} className="flex items-center justify-between gap-2 rounded border border-slate-800 px-2 py-1.5"><span className="text-slate-200">{d.name}<span className="block text-[10px] text-slate-500">{d.text.split(/\s+/).length} words{d.sample ? " · sample" : ""}</span></span><button className="text-slate-400 hover:text-red-300" aria-label={`Remove ${d.name}`} onClick={() => { setDocs((x) => x.filter((y) => y.id !== d.id)); setAns(null); }}>✕</button></li>)}</ul>
            {docs.length === 0 && <p className="mt-2 text-xs text-slate-400" data-testid="no-docs">No documents. Add some text, or restore the samples.</p>}
            <div className="mt-3 flex flex-wrap gap-2"><button className={BTN} onClick={() => file.current?.click()} disabled={busy} data-testid="upload">Upload TXT, MD or PDF</button><input ref={file} type="file" hidden accept=".txt,.md,.pdf,text/plain,application/pdf" data-testid="file" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} /><button className={BTN} onClick={() => { setDocs(SAMPLE_DOCS); setAns(null); }} data-testid="restore">Restore samples</button></div>
            <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Or paste text</summary><input className={`${INPUT} mt-2 w-full`} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" /><textarea className={`${INPUT} mt-2 w-full`} rows={5} placeholder="Paste your text here" value={text} onChange={(e) => setText(e.target.value)} aria-label="Text" data-testid="paste" /><button className={`${BTN} mt-2`} onClick={() => { addText(title, text); setText(""); setTitle(""); }} data-testid="add-text">Add text</button></details></section>
          <section className={CARD}><h2 className={H3}>Answer rules</h2>
            <label className="mt-2 block text-xs text-slate-300">Minimum similarity: <b>{rules.similarity.toFixed(2)}</b><input type="range" min={0.3} max={0.9} step={0.01} value={rules.similarity} onChange={(e) => setRules({ ...rules, similarity: Number(e.target.value) })} className="w-full accent-blue-500" data-testid="sim" /></label>
            <label className="mt-2 block text-xs text-slate-300">Share of key words in the sentence: <b>{Math.round(rules.coverage * 100)}%</b><input type="range" min={0.2} max={1} step={0.05} value={rules.coverage} onChange={(e) => setRules({ ...rules, coverage: Number(e.target.value) })} className="w-full accent-blue-500" data-testid="cov" /></label></section>
        </aside>
        <section className="space-y-3" aria-label="Question and answer">
          <div className={CARD}><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); go(q); }}><input className={`${INPUT} flex-1`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question about your documents" maxLength={300} aria-label="Question" data-testid="q" /><button className={GO} type="submit" disabled={!index || !docs.length || !q.trim()} data-testid="ask">Ask</button></form>
            <div className="mt-3 flex flex-wrap gap-1.5">{EXAMPLES.map((e) => <button key={e} className="rounded-full border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:border-blue-500" onClick={() => { setQ(e); go(e); }} disabled={!index} data-testid="example">{e}</button>)}</div></div>
          {ans && (ans.answered ? (
            <div className={CARD} data-testid="answer" data-answered="yes"><h2 className={H3}>Answer, quoted from your documents</h2>
              {ans.quotes.map((c, i) => <blockquote key={i} className="mt-3 border-l-2 border-blue-500 pl-3 text-sm text-slate-100" data-testid="quote"><Mark text={c.sentence} words={words} /><footer className="mt-1 text-[11px] text-slate-400">Source: {c.doc}, passage {c.passage}</footer></blockquote>)}
              <p className="mt-3 text-[11px] text-slate-500" data-testid="why">{ans.reason}</p></div>
          ) : (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4" data-testid="answer" data-answered="no"><h2 className="text-sm font-semibold text-amber-200">No answer found in the documents</h2><p className="mt-2 text-sm text-amber-100/90" data-testid="why">{ans.reason}</p><p className="mt-2 text-xs text-amber-100/70">The demo says this instead of guessing. You can lower the rules on the left to see what it would have quoted, but the answer may then be wrong.</p></div>))}
        </section>
        <aside className="space-y-3">
          <section className={CARD} data-testid="passages"><h2 className={H3}>Retrieved passages</h2>
            {ans ? <ol className="mt-2 space-y-2 text-xs">{ans.passages.map((p, i) => <li key={i} className="rounded border border-slate-800 p-2"><p className="text-[10px] text-slate-500">{p.doc} · passage {p.passage} · score {p.score.toFixed(2)}</p><p className="mt-1 text-slate-300"><Mark text={p.text} words={words} /></p></li>)}</ol> : <p className="mt-2 text-xs text-slate-500">Ask a question to see which passages were retrieved and how they scored.</p>}</section>
          <section className={CARD}><h2 className={H3}>Test on the sample documents</h2><p className="mt-2 text-[11px] text-slate-400">{QA_TESTS.length} questions: {QA_TESTS.filter((t) => t.expect === "answer").length} answerable (the quote must contain the right fact) and {QA_TESTS.filter((t) => t.expect === "none").length} not answerable.</p>
            <button className={`${GO} mt-2`} onClick={runTest} data-testid="run-test">Run test</button>
            {test && <div className="mt-3" data-testid="test-result"><p className="text-sm text-slate-100"><b data-testid="test-score">{test.ok} of {test.n}</b> behaved as expected with the current rules.</p><ul className="mt-2 space-y-1 text-[11px]">{test.rows.filter((r) => !r.pass).map((r) => <li key={r.q} className="text-amber-300">✗ {r.q} → {r.got}</li>)}{test.rows.every((r) => r.pass) && <li className="text-green-300">All questions behaved as expected.</li>}</ul></div>}</section>
        </aside>
      </div>
    </PcShell>
  );
}
