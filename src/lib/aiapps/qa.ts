import { chunk, content, Index, sentencesOf, stem, type Item } from "./retrieval";

/** Extractive document question answering: retrieve passages, pick the sentences that best match the question, quote them with their source, or say there is no answer. */
export interface Doc { id: string; name: string; text: string; sample?: boolean }
export interface Citation { doc: string; docId: string; passage: number; sentence: string; score: number; shared: string[] }
export interface Answer { answered: boolean; quotes: Citation[]; confidence: number; reason: string; passages: { doc: string; passage: number; text: string; score: number }[] }
export const QA_THRESHOLDS = { similarity: 0.55, coverage: 0.5 };

export async function buildIndex(docs: Doc[]) {
  const items: Item[] = docs.flatMap((d) => chunk(d.text).map((text, i) => ({ id: `${d.id}#${i + 1}`, title: d.name, text, meta: { doc: d.name, docId: d.id, passage: i + 1 } })));
  return { index: await Index.build(items), items };
}
export function ask(index: Index, question: string, t = QA_THRESHOLDS): Answer {
  const qs = new Set(content(question).map(stem)), r = index.query(question, 4, 0.5);
  const passages = r.hits.map((h) => ({ doc: String(h.item.meta?.doc), passage: Number(h.item.meta?.passage), text: h.item.text, score: h.score }));
  if (!qs.size) return { answered: false, quotes: [], confidence: 0, reason: "The question has no searchable words.", passages };
  const cands: Citation[] = [];
  for (const h of r.hits) for (const s of sentencesOf(h.item.text)) {
    const stems = new Set(content(s).map(stem)), shared = [...qs].filter((w) => stems.has(w)), cov = shared.length / qs.size, sim = index.similarity(question, s);
    cands.push({ doc: String(h.item.meta?.doc), docId: String(h.item.meta?.docId), passage: Number(h.item.meta?.passage), sentence: s, score: 0.5 * sim + 0.5 * cov, shared });
  }
  cands.sort((a, b) => b.score - a.score);
  const best = cands[0]; if (!best) return { answered: false, quotes: [], confidence: 0, reason: "No text was found to search.", passages };
  const bestCov = best.shared.length / qs.size, bestSim = index.similarity(question, best.sentence);
  const strong = bestSim >= t.similarity && bestCov >= t.coverage, manyWords = bestCov >= t.coverage && best.shared.length >= 3 && bestSim >= t.similarity - 0.15;  // several key words matched is also good evidence
  if (!strong && !manyWords) return { answered: false, quotes: [], confidence: best.score, passages, reason: `No sentence answers this closely enough (best sentence: similarity ${bestSim.toFixed(2)}, ${best.shared.length} of ${qs.size} key words; needs similarity ${t.similarity} and ${Math.round(t.coverage * 100)}% of the key words).` };
  const quotes = [best]; for (const c of cands.slice(1)) { if (quotes.length >= 2) break; if (c.score >= best.score * 0.85 && c.sentence !== best.sentence && !best.sentence.includes(c.sentence)) quotes.push(c); }
  return { answered: true, quotes, confidence: best.score, passages, reason: `Best sentence: similarity ${bestSim.toFixed(2)}, ${best.shared.length} of ${qs.size} key words matched.` };
}

export const SAMPLE_DOCS: Doc[] = [
  { id: "handbook", name: "Harbourline Workshop Handbook (fictional)", sample: true, text: `Harbourline Workshop is a fictional small manufacturing company used for this demonstration. The workshop opens at 7:30 in the morning and closes at 16:30 on weekdays. It is closed on weekends and on public holidays.

New employees complete a safety induction on their first day. The induction takes about three hours and covers fire exits, first aid and the use of protective equipment. Hearing protection is mandatory in the machining hall at all times.

Annual leave is 24 working days per year. Leave requests must be submitted at least two weeks before the planned start date through the staff portal. Requests for more than ten consecutive days need approval from the workshop manager.

Overtime must be approved by the shift supervisor before it is worked. Approved overtime is paid at one and a half times the normal hourly rate. Overtime worked on a public holiday is paid at double the normal rate.

Tools are signed out at the tool crib using a staff card. Tools must be returned and checked before the end of each shift. Lost or damaged tools must be reported to the supervisor on the same day.

Deliveries are accepted at the loading bay between 8:00 and 14:00. Deliveries without a purchase order number are not accepted. The goods-in clerk checks each delivery against its purchase order and records any shortages.` },
  { id: "safety", name: "Meridian Site Safety Procedure (fictional)", sample: true, text: `This fictional procedure describes safety rules for visitors and contractors at the Meridian construction site. All visitors must sign in at the site office and receive a visitor badge before entering the site.

Hard hats, high-visibility vests and safety boots are required in all work areas. Visitors without their own equipment can borrow it from the site office. Safety glasses are required whenever cutting, grinding or drilling is in progress.

Work at height above two metres requires a permit signed by the site manager. Scaffolding may only be used after it has been inspected and tagged by a competent person. The inspection tag must be renewed every seven days.

In an emergency, sound the alarm and go to the assembly point at the north gate. Do not use lifts during an evacuation. The site manager takes a roll call at the assembly point and reports missing persons to the emergency services.

Accidents and near misses must be reported to the site manager within one hour. A written incident report is completed by the end of the same working day. First aid kits are located in the site office and in the welfare cabin.

Vehicles must keep to a speed limit of ten kilometres per hour on site. Reversing vehicles must be guided by a banksman. Mobile phones may not be used while operating plant or machinery.` },
];

/** Measured on the sample documents: questions whose answer is in the text (with a phrase the quote must contain) and questions that are not answered by it. */
export const QA_TESTS: { q: string; expect: "answer" | "none"; contains?: string; doc?: string }[] = [
  { q: "What time does the workshop open?", expect: "answer", contains: "7:30", doc: "handbook" },
  { q: "How many days of annual leave do employees get?", expect: "answer", contains: "24 working days", doc: "handbook" },
  { q: "How is overtime on a public holiday paid?", expect: "answer", contains: "double", doc: "handbook" },
  { q: "Is hearing protection required in the machining hall?", expect: "answer", contains: "Hearing protection", doc: "handbook" },
  { q: "When are deliveries accepted at the loading bay?", expect: "answer", contains: "8:00 and 14:00", doc: "handbook" },
  { q: "How long does the safety induction take?", expect: "answer", contains: "three hours", doc: "handbook" },
  { q: "Where is the assembly point in an emergency?", expect: "answer", contains: "north gate", doc: "safety" },
  { q: "How often must the scaffolding inspection tag be renewed?", expect: "answer", contains: "seven days", doc: "safety" },
  { q: "What is the speed limit for vehicles on site?", expect: "answer", contains: "ten kilometres", doc: "safety" },
  { q: "Within what time must accidents be reported?", expect: "answer", contains: "one hour", doc: "safety" },
  { q: "Above what height is a permit needed for work?", expect: "answer", contains: "two metres", doc: "safety" },
  { q: "What is the cafeteria menu on Fridays?", expect: "none" },
  { q: "Who is the chief executive of the company?", expect: "none" },
  { q: "What salary does a machinist earn?", expect: "none" },
  { q: "Does the site have a swimming pool?", expect: "none" },
  { q: "What is the capital of France?", expect: "none" },
];
