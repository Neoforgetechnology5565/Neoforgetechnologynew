/**
 * Small retrieval engine shared by the AI Development demos: BM25 keyword scoring, semantic scoring (IDF-weighted average of pre-trained
 * 300-dimensional word vectors) and a hybrid of both. It runs in the browser (and in Node for tests). No language model is involved.
 */
export const STOP = new Set("good like tell please want need make look using use a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those not no do does did have has had will would can could should may might i you he she we they them his her their our your my me us there here than then so such into over under about after before between during again further once very just also only same too both each few more most other some any all what which who whom whose when where why how up down out off s t don now".split(" "));
export const tokens = (s: string): string[] => s.toLowerCase().match(/[a-z][a-z'-]*[a-z]|[a-z]|\d+/g) ?? [];
/** Very light stemming for matching (owns -> own, systems -> system); word vectors still use the original word. */
export const stem = (w: string): string => (w.length > 3 && w.endsWith("ies") ? w.slice(0, -3) + "y" : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
export const content = (s: string): string[] => tokens(s).filter((t) => !STOP.has(t));

export interface Vectors { u16: Uint16Array; w2r: Record<string, number>; dim: number }
const h2f = (h: number) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff; return e === 0 ? s * 2 ** -14 * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * 2 ** (e - 15) * (1 + f / 1024); };
let loader: () => Promise<Vectors> = async () => {
  const [b, w, m] = await Promise.all([fetch("/ml/models/vectors.f16").then((r) => r.arrayBuffer()), fetch("/ml/models/word2row.json").then((r) => r.json()), fetch("/ml/models/vectors.json").then((r) => r.json())]);
  return { u16: new Uint16Array(b), w2r: w as Record<string, number>, dim: (m as { dim: number }).dim };
};
let loaded: Promise<Vectors> | null = null;
/** Tests supply their own loader (reading the same files from disk). */
export function setVectorLoader(fn: () => Promise<Vectors>) { loader = fn; loaded = null; }
export const loadVectors = () => (loaded ??= loader());
const rows = new Map<number, Float32Array>();
const rowOf = (v: Vectors, r: number) => { let x = rows.get(r); if (!x) { x = new Float32Array(v.dim); for (let i = 0; i < v.dim; i++) x[i] = h2f(v.u16[r * v.dim + i]); rows.set(r, x); } return x; };

export interface Item { id: string; title: string; text: string; meta?: Record<string, string | number> }
export interface Hit { item: Item; score: number; semantic: number; bm25: number; matching: string[] }
export interface QueryResult { hits: Hit[]; queryTerms: string[]; termsWithVectors: string[] }

export class Index {
  private toks: string[][]; private stoks: string[][]; private df = new Map<string, number>(); private avg = 1; private emb: (Float32Array | null)[] = [];
  private constructor(readonly items: Item[], private v: Vectors) {
    this.toks = items.map((i) => content(`${i.title} ${i.text}`)); this.stoks = this.toks.map((t) => t.map(stem));
    for (const t of this.stoks) for (const w of new Set(t)) this.df.set(w, (this.df.get(w) ?? 0) + 1);
    this.avg = this.toks.reduce((a, t) => a + t.length, 0) / Math.max(1, items.length) || 1;
    this.emb = this.toks.map((t) => this.embed(t));
  }
  static async build(items: Item[]): Promise<Index> { return new Index(items, await loadVectors()); }
  private idf(raw: string) { const t = stem(raw), n = this.items.length, d = this.df.get(t) ?? 0; return Math.log(1 + (n - d + 0.5) / (d + 0.5)); }
  private embed(ts: string[]): Float32Array | null {
    const acc = new Float32Array(this.v.dim); let ws = 0;
    for (const t of ts) { const r = this.v.w2r[t] ?? this.v.w2r[stem(t)]; if (r !== undefined) { const w = this.idf(t), row = rowOf(this.v, r); for (let i = 0; i < this.v.dim; i++) acc[i] += w * row[i]; ws += w; } }
    if (!ws) return null; let n = 0; for (const a of acc) n += a * a; n = Math.sqrt(n) || 1; for (let i = 0; i < acc.length; i++) acc[i] /= n; return acc;
  }
  /** Cosine similarity between a free text and an arbitrary text, using this index's IDF weights. */
  similarity(a: string, b: string): number { const x = this.embed(content(a)), y = this.embed(content(b)); if (!x || !y) return 0; let d = 0; for (let i = 0; i < x.length; i++) d += x[i] * y[i]; return d; }
  /** Rank every item by closeness to the question: a blend of word-vector similarity to the item\'s title, hybrid retrieval score, and shared content words. */
  rank(q: string): { item: Item; qSim: number; shared: number; coverage: number; rank: number }[] {
    const qt = content(q), qs = new Set(qt.map(stem)), res = this.query(q, this.items.length), byId = new Map(res.hits.map((h) => [h.item.id, h]));
    const titleCov = (item: Item) => { const ts = new Set(content(item.title).map(stem)); return qs.size ? [...qs].filter((t) => ts.has(t)).length / qs.size : 0; };
    return this.items.map((item) => { const h = byId.get(item.id)!, qSim = this.similarity(q, item.title), shared = h.matching.length; return { item, qSim, shared, coverage: qs.size ? shared / qs.size : 0, rank: 0.4 * qSim + 0.15 * h.score + 0.15 * (qs.size ? shared / qs.size : 0) + 0.3 * titleCov(item) }; }).sort((a, b) => b.rank - a.rank);
  }
  query(q: string, k = 5, alpha = 0.5): QueryResult {
    const qt = content(q), qs = new Set(qt.map(stem)), n = this.items.length, bm = new Array(n).fill(0), sem = new Array(n).fill(0);
    this.stoks.forEach((tt, i) => { const tf = new Map<string, number>(); for (const t of tt) tf.set(t, (tf.get(t) ?? 0) + 1); for (const t of qs) { const c = tf.get(t); if (c) bm[i] += (this.idf(t) * c * 2.2) / (c + 1.2 * (0.25 + (0.75 * tt.length) / this.avg)); } });
    const qe = this.embed(qt); if (qe) this.emb.forEach((pe, i) => { if (pe) { let d = 0; for (let j = 0; j < qe.length; j++) d += pe[j] * qe[j]; sem[i] = d; } });
    const norm = (a: number[]) => { const hi = Math.max(...a), lo = Math.min(...a); return hi > lo ? a.map((x) => (x - lo) / (hi - lo)) : a.map(() => 0); }, ns = norm(sem), nb = norm(bm);
    const score = sem.map((_, i) => alpha * ns[i] + (1 - alpha) * nb[i]);
    const hits = score.map((_, i) => i).sort((a, b) => score[b] - score[a]).slice(0, k).map((i): Hit => ({ item: this.items[i], score: score[i], semantic: sem[i], bm25: bm[i], matching: [...qs].filter((t) => this.stoks[i].includes(t)) }));
    return { hits, queryTerms: qt, termsWithVectors: qt.filter((t) => t in this.v.w2r || stem(t) in this.v.w2r) };
  }
}

export function sentencesOf(text: string): string[] { return text.replace(/\r/g, "").replace(/[ \t]+/g, " ").split(/(?<=[.!?])\s+|\n{2,}|\n(?=[#\-*•] )/).map((s) => s.replace(/^[#\-*•]\s*/, "").trim()).filter((s) => s.split(/\s+/).length >= 3); }
export function chunk(text: string, target = 70, overlap = 15): string[] {
  const sents = sentencesOf(text), out: string[] = []; let cur: string[] = [], n = 0;
  for (const s of sents) { const w = s.split(/\s+/).length; if (cur.length && n + w > target) { out.push(cur.join(" ")); const keep: string[] = []; let m = 0; for (const t of [...cur].reverse()) { m += t.split(/\s+/).length; keep.unshift(t); if (m >= overlap) break; } cur = keep; n = keep.reduce((a, t) => a + t.split(/\s+/).length, 0); } cur.push(s); n += w; }
  if (cur.length) out.push(cur.join(" ")); return out.filter((c) => c.split(/\s+/).length >= 4);
}
