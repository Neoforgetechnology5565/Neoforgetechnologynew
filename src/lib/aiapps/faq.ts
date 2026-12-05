import { DEFAULT_FAQS } from "../defaults";
import { HUB_FAQS } from "../services-hub";
import { SERVICES } from "../services";
import { PRICING_DISCLAIMER, RANGES } from "../pricing";
import { content, Index, type Item } from "./retrieval";

/** The chatbot's approved content: only text that is already published on this site (FAQs, service FAQs, process and pricing statements). */
export interface Entry { id: string; q: string; a: string; source: string; link?: string }
export function siteEntries(): Entry[] {
  const out: Entry[] = [];
  DEFAULT_FAQS.forEach((f, i) => out.push({ id: `faq-${i}`, q: f.question, a: f.answer, source: "Website FAQ", link: "/about" }));
  HUB_FAQS.forEach((f, i) => out.push({ id: `hub-${i}`, q: f.q, a: f.a, source: "Services page FAQ", link: "/services" }));
  for (const s of SERVICES) s.faqs.forEach((f, i) => out.push({ id: `svc-${s.slug}-${i}`, q: f.q, a: f.a, source: s.name, link: `/services/${s.slug}` }));
  out.push({ id: "price-ranges", q: "How much does a project cost? What are your price ranges?", a: `Indicative budgets are Basic ${RANGES.BASIC}, Standard ${RANGES.STANDARD} and Premium ${RANGES.PREMIUM} (USD). ${PRICING_DISCLAIMER}`, source: "Pricing page", link: "/pricing" });
  return out;
}

export const itemsOf = (entries: Entry[]): Item[] => entries.map((e) => ({ id: e.id, title: e.q, text: e.a, meta: { source: e.source, link: e.link ?? "" } }));

export interface Reply { answered: boolean; entry?: Entry; confidence: number; reason: string; alternatives: Entry[]; shared: number }
/** Decision rule: answer only when the best entry is close to the question in meaning AND shares enough of its key words; otherwise hand over to a person. */
export const THRESHOLDS = { similarity: 0.62, minShared: 1, minCoverage: 0.4 };
export function answer(index: Index, entries: Entry[], question: string, t = THRESHOLDS): Reply {
  const byId = new Map(entries.map((e) => [e.id, e])), ranked = index.rank(question), top = ranked[0];
  if (!top || !content(question).length) return { answered: false, confidence: 0, shared: 0, reason: "The question has no searchable words.", alternatives: [] };
  const alts = ranked.slice(1, 3).map((r) => byId.get(r.item.id)!).filter(Boolean), ok = top.qSim >= t.similarity && top.shared >= t.minShared && top.coverage >= t.minCoverage;
  if (ok) return { answered: true, entry: byId.get(top.item.id), confidence: top.qSim, shared: top.shared, reason: `Closest approved entry: similarity ${top.qSim.toFixed(2)}, ${top.shared} shared key word${top.shared === 1 ? "" : "s"}.`, alternatives: alts };
  return { answered: false, confidence: top.qSim, shared: top.shared, reason: top.qSim < t.similarity ? `No approved entry is close enough (best similarity ${top.qSim.toFixed(2)}, needs ${t.similarity}).` : "The best entry shares too few key words with the question.", alternatives: alts };
}

/** Test questions with the entry they should reach (in scope) or none (out of scope), used to measure the bot instead of asserting it works. */
export const TESTS: { q: string; expect: "answer" | "handover"; entry?: string[] }[] = [
  { q: "How does a project start?", expect: "answer", entry: ["How does a project start"] },
  { q: "Who will own the software you build for us?", expect: "answer", entry: ["Who owns the software"] },
  { q: "Can the software run on our own servers?", expect: "answer", entry: ["run on our own servers"] },
  { q: "What do your price ranges look like?", expect: "answer", entry: ["price ranges"] },
  { q: "Which Revit versions are supported?", expect: "answer", entry: ["Revit versions"] },
  { q: "Can you check models against our BIM standard?", expect: "answer", entry: ["BIM execution plan", "IFC"] },
  { q: "How accurate is a photogrammetry result?", expect: "answer", entry: ["photogrammetry"] },
  { q: "Will our data train public models?", expect: "answer", entry: ["train public models", "data"] },
  { q: "Can an AI agent make mistakes?", expect: "answer", entry: ["make mistakes"] },
  { q: "Do you build software for existing systems we already use?", expect: "answer", entry: ["existing systems"] },
  { q: "What is the weather in Paris tomorrow?", expect: "handover" },
  { q: "Can you recommend a good pizza restaurant?", expect: "handover" },
  { q: "Who won the football match yesterday?", expect: "handover" },
  { q: "Tell me a joke about cats", expect: "handover" },
  { q: "What is the capital of Australia?", expect: "handover" },
  { q: "Translate good morning into Japanese", expect: "handover" },
];
