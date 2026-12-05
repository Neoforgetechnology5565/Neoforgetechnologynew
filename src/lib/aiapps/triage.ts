import { content, stem } from "./retrieval";

/** Request triage: a naive Bayes text classifier trained in the browser on labelled example messages, plus rule-based field extraction and an approval policy. No language model is used. */
export const CLASSES = ["billing", "support", "sales", "scheduling", "complaint"] as const;
export type Cls = (typeof CLASSES)[number];
export const TEAM: Record<Cls, string> = { billing: "Accounts team", support: "Technical support", sales: "Sales team", scheduling: "Project coordination", complaint: "Customer care manager" };
export interface Message { id: string; from: string; subject: string; body: string; label?: Cls }

const feats = (text: string): string[] => { const w = content(text).map(stem); const out = [...w]; for (let i = 0; i + 1 < w.length; i++) out.push(`${w[i]}_${w[i + 1]}`); return out; };
export class NaiveBayes {
  private counts = new Map<Cls, Map<string, number>>(); private totals = new Map<Cls, number>(); private docs = new Map<Cls, number>(); private vocab = new Set<string>(); n = 0;
  train(rows: { text: string; label: Cls }[]) { for (const r of rows) { const c = this.counts.get(r.label) ?? new Map(); for (const f of feats(r.text)) { c.set(f, (c.get(f) ?? 0) + 1); this.totals.set(r.label, (this.totals.get(r.label) ?? 0) + 1); this.vocab.add(f); } this.counts.set(r.label, c); this.docs.set(r.label, (this.docs.get(r.label) ?? 0) + 1); this.n++; } return this; }
  /** Class probabilities (softmax of the log posteriors) and the words that pushed hardest toward the winning class. */
  predict(text: string): { label: Cls; confidence: number; probs: Record<Cls, number>; why: string[] } {
    const f = feats(text), V = this.vocab.size, lp = {} as Record<Cls, number>;
    for (const c of CLASSES) { const cc = this.counts.get(c), tot = this.totals.get(c) ?? 0; let s = Math.log(((this.docs.get(c) ?? 0) + 1) / (this.n + CLASSES.length)); for (const x of f) s += Math.log(((cc?.get(x) ?? 0) + 1) / (tot + V)); lp[c] = s; }
    const m = Math.max(...Object.values(lp)), z = CLASSES.reduce((a, c) => a + Math.exp(lp[c] - m), 0), probs = {} as Record<Cls, number>; for (const c of CLASSES) probs[c] = Math.exp(lp[c] - m) / z;
    const label = CLASSES.reduce((a, b) => (probs[b] > probs[a] ? b : a)), cc = this.counts.get(label), tot = this.totals.get(label) ?? 0;
    const why = [...new Set(f)].map((x) => { const other = CLASSES.filter((c) => c !== label).reduce((a, c) => a + ((this.counts.get(c)?.get(x) ?? 0) + 1) / ((this.totals.get(c) ?? 0) + V), 0) / (CLASSES.length - 1); return { x, w: Math.log((((cc?.get(x) ?? 0) + 1) / (tot + V)) / other) }; }).filter((e) => e.w > 0.4).sort((a, b) => b.w - a.w).slice(0, 4).map((e) => e.x.replace(/_/g, " "));
    return { label, confidence: probs[label], probs, why };
  }
}

export interface Fields { orders: string[]; emails: string[]; amounts: string[]; dates: string[]; urgent: boolean }
export function extract(text: string): Fields {
  const u = (a: string[] | null) => [...new Set(a ?? [])];
  return { orders: u(text.match(/\b(?:INV|ORD|PO|TKT|QT)-\d{3,}\b|#\d{4,}\b/gi)), emails: u(text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g)), amounts: u(text.match(/(?:[$€£]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP)\b)/g)),
    dates: u(text.match(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}(?:st|nd|rd|th)?\s(?:January|February|March|April|May|June|July|August|September|October|November|December)\b|\b(?:next|this)\s(?:Monday|Tuesday|Wednesday|Thursday|Friday|week|month)\b|\b(?:tomorrow|today)\b/gi)), urgent: /\b(urgent|asap|immediately|emergency|down|blocked|deadline)\b/i.test(text) };
}

export interface Policy { autoThreshold: number; neverAuto: Cls[]; maxAutoAmount: number }
export const DEFAULT_POLICY: Policy = { autoThreshold: 0.9, neverAuto: ["complaint", "billing"], maxAutoAmount: 0 };
export function decide(cls: Cls, confidence: number, f: Fields, p: Policy): { auto: boolean; reason: string } {
  if (p.neverAuto.includes(cls)) return { auto: false, reason: `${cls} messages always need a person to approve.` };
  if (f.urgent) return { auto: false, reason: "Marked urgent, so a person approves it." };
  if (confidence < p.autoThreshold) return { auto: false, reason: `Confidence ${(confidence * 100).toFixed(0)}% is below the ${(p.autoThreshold * 100).toFixed(0)}% automatic threshold.` };
  return { auto: true, reason: `Confidence ${(confidence * 100).toFixed(0)}% meets the threshold and the category is allowed to run automatically.` };
}
export function draft(m: Message, cls: Cls, f: Fields): string {
  const ref = f.orders[0] ? ` (reference ${f.orders[0]})` : "", when = f.dates[0] ? ` We noted the date ${f.dates[0]}.` : "";
  const t: Record<Cls, string> = {
    billing: `Thank you for your message${ref}. Our accounts team will review it and reply within two working days.${when}`,
    support: `Thank you for reporting this${ref}. Our technical support team will look into it and come back to you with next steps.${when}`,
    sales: `Thank you for your interest. A member of our sales team will contact you to discuss your needs and next steps.${when}`,
    scheduling: `Thank you for your message${ref}. Our project coordinator will confirm a suitable time with you.${when}`,
    complaint: `We are sorry about your experience${ref}. Your message has been passed to our customer care manager, who will contact you personally.`,
  };
  return `Hello,\n\n${t[cls]}\n\nKind regards\nNeo Forge Technology (draft: a person reviews this before it is sent)`;
}

const M = (label: Cls, subject: string, body: string) => ({ label, subject, body });
/** Fictional example messages. The first eight of each class train the model; the last four are held back to measure it. */
const DATA: ReturnType<typeof M>[] = [
  M("billing", "Invoice INV-20418 total", "Hello, the total on invoice INV-20418 is $1,250 but our purchase order says $1,150. Please can you check the amount and send a corrected invoice."),
  M("billing", "Payment received?", "We paid invoice INV-20377 by bank transfer on 2026-11-03. Can you confirm that the payment has arrived and send us a receipt?"),
  M("billing", "Change of billing address", "Please update our billing address on all future invoices. The new address is on the attached form. Our VAT number stays the same."),
  M("billing", "Credit note request", "We returned two licences last month. Could you issue a credit note for the amount of $480 against invoice INV-20352?"),
  M("billing", "Statement of account", "Could you send a statement of account for the last quarter so our finance department can reconcile the payments and open invoices?"),
  M("billing", "Duplicate charge", "Our card was charged twice for the subscription renewal on the 5th. Please refund the duplicate payment of 99 USD."),
  M("billing", "Payment terms", "Can we change the payment terms for the next project from 30 days to 45 days? Our accounts payable process needs more time."),
  M("billing", "Tax invoice needed", "We need a proper tax invoice with our company registration number for the payment we made last week, for our accountant."),
  M("billing", "Wrong currency on invoice", "The invoice INV-20466 shows euros but we agreed to pay in dollars. Please reissue it in the correct currency."),
  M("billing", "Late fee question", "A late fee of $35 was added to our latest invoice but we paid before the due date. Please review the charge."),
  M("billing", "Bank details", "Please confirm the bank account details for payments, because the details on the invoice differ from the previous one."),
  M("billing", "Invoice copy", "I cannot find invoice INV-20301 in my email. Could you resend a copy of it for our records?"),
  M("support", "App will not start", "The desktop application crashes at startup after the latest update. It shows an error about a missing library. We are on Windows 11."),
  M("support", "Login problem", "Several users cannot log in to the portal since this morning. The page says invalid password even after a reset."),
  M("support", "Export is blank", "When we export the report to PDF the file is empty. It worked last week. Is there a known bug or a setting we should check?"),
  M("support", "Plugin error in Revit", "The Revit plugin shows an exception when we run the parameter tool on a large model. I can send the log file and the error message."),
  M("support", "Slow processing", "The video analysis takes much longer than before, almost an hour for a short clip. Has something changed on the server?"),
  M("support", "How do I configure", "How do I configure the alert zones in the dashboard? I could not find the setting in the documentation."),
  M("support", "Server down", "Our instance is not responding and the dashboard shows a timeout error. We need this fixed as soon as possible, it is urgent."),
  M("support", "Data not syncing", "New records are not syncing between the mobile app and the web application. The sync button just spins."),
  M("support", "Installation failed", "The installer stops at 80 percent with an access denied error. We are running it as administrator on Windows 10."),
  M("support", "Wrong results", "The detection model misses several objects in our images that it found before. Could the configuration have been reset?"),
  M("support", "Password reset email", "The password reset email never arrives for one of our users. We checked the spam folder and the address is correct."),
  M("support", "API returns 500", "Calls to the API endpoint return a 500 internal server error since yesterday. The request body has not changed."),
  M("sales", "Quote for computer vision", "We would like a quote for a computer vision system that counts vehicles at our depot entrance. What information do you need from us?"),
  M("sales", "Interested in a custom plugin", "Our engineering firm is interested in a custom AutoCAD plugin to automate title blocks. Can we arrange a call to discuss the price?"),
  M("sales", "Pricing for chatbot", "We are considering an AI chatbot for our website. What does a project like that cost and how long does it take?"),
  M("sales", "Request a demo", "Could you give us a demonstration of your document question answering? We are evaluating several suppliers this month."),
  M("sales", "Partnership enquiry", "We are a systems integrator and would like to discuss working together on projects that need computer vision."),
  M("sales", "Budget and scope", "Our budget is around $10,000 for a point cloud processing tool. Is that realistic, and what would be included?"),
  M("sales", "Do you offer maintenance", "After a project is delivered, do you offer a support and maintenance contract? We want to understand the ongoing costs before we decide."),
  M("sales", "Proposal for BIM checks", "We need a proposal for an automatic IFC model checking tool for our design team of twenty people."),
  M("sales", "New project enquiry", "Hello, we plan a new project to read invoices automatically with OCR. Could you send a proposal and an estimate?"),
  M("sales", "Can you build this", "Do you build mobile applications with machine learning for plant disease detection? We would like to talk about a proposal."),
  M("sales", "Volume licence", "If we need the software for five sites, is there a volume discount or a package price?"),
  M("sales", "Request for brochure", "Please send us your company profile and examples of similar projects so we can include you in our supplier shortlist."),
  M("scheduling", "Meeting next week", "Can we schedule a project review meeting for next Tuesday afternoon? Please let me know which times suit you."),
  M("scheduling", "Reschedule our call", "I need to move our call from Thursday to Friday morning because of a site visit. Is 10:00 possible?"),
  M("scheduling", "Delivery date", "When can we expect the next milestone delivery? Our team has planned the testing for 2026-12-14 and needs the build before then."),
  M("scheduling", "Workshop booking", "We would like to book a training workshop for our staff at the end of the month. What dates do you have available?"),
  M("scheduling", "Site visit", "Our engineer will be on site on 15 January. Can your team send someone to take the scans on that day?"),
  M("scheduling", "Kick-off timing", "The contract is signed. When can the project kick-off meeting take place? We are free any day this week."),
  M("scheduling", "Change deadline", "Could we extend the deadline for the review by one week? Our team is on leave until the 20th."),
  M("scheduling", "Availability tomorrow", "Are you available tomorrow at 14:00 for a quick call about the data we will send? It will take twenty minutes."),
  M("scheduling", "Calendar invite", "I did not receive the calendar invite for the planning meeting on Monday. Please resend it to my work address."),
  M("scheduling", "Time zone question", "Our office is in a different time zone. What time is the demo on Wednesday in our local time?"),
  M("scheduling", "Project timeline", "Could you share the updated project timeline with the dates for each phase so we can plan our internal reviews?"),
  M("scheduling", "Postpone training", "We have to postpone the training session until after the holidays. Which dates in January could work for you?"),
  M("complaint", "Very disappointed", "I am very disappointed with the quality of the delivered software. It does not do what we agreed and nobody has answered our emails."),
  M("complaint", "Unacceptable delay", "The project is three weeks late and we were not told. This is unacceptable and it has cost us money. I want an explanation."),
  M("complaint", "Poor communication", "We have asked for an update five times and received no reply. Your communication has been poor throughout this project."),
  M("complaint", "Not as promised", "The accuracy you promised in the proposal is not achieved in practice. We feel misled and would like to discuss compensation."),
  M("complaint", "Rude support agent", "The support agent was rude and dismissive on the phone yesterday. I expect an apology and better treatment of customers."),
  M("complaint", "Formal complaint", "Please treat this as a formal complaint. The same defect has been reported three times and is still not fixed."),
  M("complaint", "Bad experience", "My experience with your company has been terrible. The delivery was wrong, the documentation is missing and I am considering cancelling."),
  M("complaint", "Refund demand", "The product is useless for our needs and we feel the service was misrepresented. We demand a full refund and an apology."),
  M("complaint", "Missed commitments", "You missed every commitment so far, and each time we had to chase you. We are unhappy and need a senior person to call us."),
  M("complaint", "Data handled badly", "Our files were shared with the wrong person on your team. This is a serious mistake and we are very upset about it."),
  M("complaint", "Not satisfied", "We are not satisfied with the final delivery. Several features are broken and the response to our problems has been slow and careless."),
  M("complaint", "Worst service", "This is the worst service we have had from a supplier. Please escalate this to your manager, we want to be contacted today."),
];
const per = new Map<Cls, number>();
export const MESSAGES: (Message & { label: Cls; split: "train" | "test" })[] = DATA.map((d, i) => { const n = per.get(d.label!) ?? 0; per.set(d.label!, n + 1); return { id: `m${i + 1}`, from: `contact${i + 1}@example.com`, subject: d.subject, body: d.body, label: d.label!, split: n < 8 ? "train" : "test" }; });
export const baseTraining = () => MESSAGES.filter((m) => m.split === "train").map((m) => ({ text: `${m.subject} ${m.body}`, label: m.label }));
export const trainOn = (extra: { text: string; label: Cls }[] = []) => new NaiveBayes().train([...baseTraining(), ...extra]);

export function evaluate(model: NaiveBayes, exclude: Set<string> = new Set()) {
  const test = MESSAGES.filter((m) => m.split === "test" && !exclude.has(m.id)), conf: Record<string, number> = {}; let ok = 0;
  for (const m of test) { const p = model.predict(`${m.subject} ${m.body}`).label; conf[`${m.label}>${p}`] = (conf[`${m.label}>${p}`] ?? 0) + 1; if (p === m.label) ok++; }
  const per = CLASSES.map((c) => { const tp = conf[`${c}>${c}`] ?? 0, fn = CLASSES.reduce((a, k) => a + (k === c ? 0 : conf[`${c}>${k}`] ?? 0), 0), fp = CLASSES.reduce((a, k) => a + (k === c ? 0 : conf[`${k}>${c}`] ?? 0), 0); return { cls: c, precision: tp + fp ? tp / (tp + fp) : 0, recall: tp + fn ? tp / (tp + fn) : 0 }; });
  return { accuracy: test.length ? ok / test.length : 0, n: test.length, conf, per };
}
