import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Index, setVectorLoader, stem } from "./retrieval";
import { answer, itemsOf, siteEntries, TESTS } from "./faq";
import { ask, buildIndex, QA_TESTS, SAMPLE_DOCS } from "./qa";
import { CLASSES, decide, DEFAULT_POLICY, draft, evaluate, extract, MESSAGES, NaiveBayes, baseTraining, trainOn } from "./triage";

const dir = "public/ml/models/";
setVectorLoader(async () => { const b = readFileSync(dir + "vectors.f16"); return { u16: new Uint16Array(b.buffer, b.byteOffset, b.byteLength / 2), w2r: JSON.parse(readFileSync(dir + "word2row.json", "utf8")), dim: 300 }; });
let fails = 0; const t = async (n: string, f: () => void | Promise<void>) => { try { await f(); console.log("ok  ", n); } catch (e) { fails++; console.log("FAIL", n, e instanceof Error ? e.message : e); } };

(async () => {
  await t("stemming", () => { assert.equal(stem("owns"), "own"); assert.equal(stem("systems"), "system"); assert.equal(stem("business"), "business"); });
  const entries = siteEntries(), idx = await Index.build(itemsOf(entries));
  await t("chatbot: built from published site content", () => { assert.ok(entries.length > 60); assert.ok(entries.every((e) => e.q && e.a && e.source)); });
  await t("chatbot: the built-in test set passes", () => { const bad = TESTS.filter((x) => { const r = answer(idx, entries, x.q); return (x.expect === "answer") !== r.answered || (!!x.entry && r.answered && !x.entry.some((y) => r.entry!.q.includes(y) || r.entry!.a.includes(y))); }); assert.deepEqual(bad.map((b) => b.q), []); });
  await t("chatbot: held-out questions (not used for tuning)", () => {
    const yes = ["How long does a Revit plugin take?", "Do we own the plugin?", "Can reports be shared with people who do not have Revit?", "Is our data kept private?"], no = ["How tall is Mount Everest?", "Give me a recipe for pancakes", "What is the stock price of Apple?", "Who is the president of Brazil?"];
    const wrongYes = yes.filter((q) => !answer(idx, entries, q).answered), wrongNo = no.filter((q) => answer(idx, entries, q).answered); assert.ok(wrongYes.length <= 1, "answerable missed: " + wrongYes.join("|")); assert.deepEqual(wrongNo, []);
  });
  await t("chatbot: switching an entry off removes its answer", async () => { const left = entries.filter((e) => !/Who owns the software/.test(e.q)), ix2 = await Index.build(itemsOf(left)), r = answer(ix2, left, "Who owns the software you build?"); assert.ok(!r.answered || !/Who owns the software/.test(r.entry!.q)); });
  await t("chatbot: an added entry is used", async () => { const e2 = [...entries, { id: "x1", q: "Do you offer weekend support?", a: "Weekend support is available by agreement.", source: "Added" }], ix2 = await Index.build(itemsOf(e2)), r = answer(ix2, e2, "Is weekend support offered?"); assert.ok(r.answered && r.entry!.id === "x1"); });

  const { index: qi } = await buildIndex(SAMPLE_DOCS);
  await t("document Q&A: sample test set passes (answers quote the right fact; unanswerable ones are refused)", () => { const bad = QA_TESTS.filter((x) => { const a = ask(qi, x.q); return x.expect === "answer" ? !(a.answered && a.quotes.some((c) => c.sentence.includes(x.contains!))) : a.answered; }); assert.deepEqual(bad.map((b) => b.q), []); });
  await t("document Q&A: cites the right document", () => { const a = ask(qi, "Where is the assembly point in an emergency?"); assert.ok(a.answered && a.quotes[0].doc.includes("Meridian")); const b = ask(qi, "How many days of annual leave do employees get?"); assert.ok(b.answered && b.quotes[0].doc.includes("Harbourline")); });
  await t("document Q&A: held-out phrasing", () => { const a = ask(qi, "When must incidents be reported to the site manager?"); assert.ok(a.answered && /one hour/.test(a.quotes.map((q) => q.sentence).join(" "))); assert.ok(!ask(qi, "What colour is the company logo?").answered); });
  await t("document Q&A: raising the thresholds makes it refuse", () => { const a = ask(qi, "What time does the workshop open?", { similarity: 0.99, coverage: 1 }); assert.ok(!a.answered); });

  const m = trainOn(), e = evaluate(m);
  await t("triage: 60 labelled messages, 5 classes, 40 train and 20 held-out", () => { assert.equal(MESSAGES.length, 60); assert.equal(baseTraining().length, 40); assert.equal(e.n, 20); assert.equal(CLASSES.length, 5); });
  await t("triage: held-out accuracy is well above chance (20%) but not perfect", () => { assert.ok(e.accuracy >= 0.5, "accuracy " + e.accuracy); assert.ok(e.accuracy < 1); });
  await t("triage: probabilities sum to 1 and name the winning class", () => { const p = m.predict("Please send a corrected invoice for the wrong amount"); assert.ok(Math.abs(Object.values(p.probs).reduce((a, b) => a + b, 0) - 1) < 1e-9); assert.equal(p.label, "billing"); });
  await t("triage: a correction retrains the model and changes its prediction", () => { const text = "Could you share the roadmap for next quarter"; const before = new NaiveBayes().train(baseTraining()).predict(text).label, after = new NaiveBayes().train([...baseTraining(), ...Array.from({ length: 6 }, () => ({ text, label: before === "sales" ? "support" as const : "sales" as const }))]).predict(text).label; assert.notEqual(before, after); });
  await t("triage: extraction", () => { const f = extract("Invoice INV-20418 total $1,250 due 2026-11-03. URGENT. Write to a@b.com about #55123, meeting next Tuesday"); assert.deepEqual(f.orders.sort(), ["#55123", "INV-20418"]); assert.deepEqual(f.amounts, ["$1,250"]); assert.deepEqual(f.dates.sort(), ["2026-11-03", "next Tuesday"]); assert.deepEqual(f.emails, ["a@b.com"]); assert.ok(f.urgent); assert.ok(!extract("hello there").urgent); });
  await t("triage: approval policy", () => { const f = { orders: [], emails: [], amounts: [], dates: [], urgent: false }; assert.ok(decide("sales", 0.97, f, DEFAULT_POLICY).auto); assert.ok(!decide("sales", 0.6, f, DEFAULT_POLICY).auto); assert.ok(!decide("complaint", 0.99, f, DEFAULT_POLICY).auto); assert.ok(!decide("sales", 0.99, { ...f, urgent: true }, DEFAULT_POLICY).auto); });
  await t("triage: drafts mention the reference and say a person reviews them", () => { const d = draft(MESSAGES[0], "billing", extract("INV-20418")); assert.ok(d.includes("INV-20418") && /person reviews/.test(d)); });
  if (fails) { console.log(fails + " test(s) failed"); process.exit(1); } console.log("all aiapps tests passed");
})();
