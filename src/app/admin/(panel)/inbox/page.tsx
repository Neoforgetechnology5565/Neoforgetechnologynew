"use client";
import { COUNTRY_NAME } from "@/lib/countries";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { PageTitle, useToast } from "@/components/admin/ui";
import { placeName } from "@/lib/analytics/geo";
import { formatBytes, formatDateTime } from "@/lib/utils";
import type { Inquiry } from "@/lib/types";

export default function Inbox() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const toast = useToast();
  const load = useCallback(() => api<{ items: Inquiry[] }>("/api/admin/inquiries").then((r) => setItems(r.items)).catch(toast.err), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  const cur = items.find((i) => i.id === sel);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  async function sendReply() {
    if (!cur || !reply.trim()) return;
    setSending(true);
    try {
      const r = await api<{ at: number }>(`/api/admin/inquiries/${cur.id}/reply`, "POST", { text: reply.trim() });
      setItems((l) => l.map((x) => (x.id === cur.id ? { ...x, status: "read", replies: [...(x.replies ?? []), { at: r.at, text: reply.trim() }] } : x)));
      setReply(""); toast.ok(`Reply emailed to ${cur.email}`);
    } catch (e) { toast.err(e); }
    setSending(false);
  }

  async function setStatus(i: Inquiry, status: "read" | "unread") {
    setItems((l) => l.map((x) => (x.id === i.id ? { ...x, status } : x)));
    await api(`/api/admin/inquiries/${i.id}`, "PATCH", { status }).catch(toast.err);
  }
  function open(i: Inquiry) { setSel(i.id); if (i.status === "unread") setStatus(i, "read"); }
  async function remove(i: Inquiry) {
    if (!confirm("Delete this inquiry permanently?")) return;
    await api(`/api/admin/inquiries/${i.id}`, "DELETE").catch(toast.err);
    setSel(null); load();
  }

  return (
    <>
      <PageTitle title={`Inquiries (${items.filter((i) => i.status === "unread").length} unread)`} />
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <div className={`${cur ? "hidden lg:block" : ""} max-h-[75dvh] divide-y divide-paper/10 overflow-y-auto border border-paper/15 bg-ink-900`}>
          {items.length === 0 && <p className="p-5 text-sm text-paper/50">No inquiries yet.</p>}
          {items.map((i) => (
            <button key={i.id} onClick={() => open(i)} className={`block w-full p-3 text-left text-sm hover:bg-paper/5 ${sel === i.id ? "bg-paper/10" : ""}`}>
              <div className="flex items-center justify-between gap-2"><span className={i.status === "unread" ? "font-semibold" : "text-paper/70"}>{i.status === "unread" && <span className="mr-2 inline-block h-2 w-2 bg-forge" />}{i.name}</span><span className="text-[11px] text-paper/45">{formatDateTime(i.createdAt)}</span></div>
              <p className="truncate text-xs text-paper/50">{i.projectType}{i.company ? ` · ${i.company}` : ""}</p>
            </button>
          ))}
        </div>
        {cur ? (
          <article className="border border-paper/15 bg-ink-900 p-5">
            <button className="mb-3 text-sm text-forge lg:hidden" onClick={() => setSel(null)}>← Back</button>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl font-semibold">{cur.name}</h2><a className="text-sm text-forge" href={`mailto:${cur.email}`}>{cur.email}</a></div>
              <div className="flex gap-3 text-sm"><button className="hover:text-forge" onClick={() => setStatus(cur, cur.status === "read" ? "unread" : "read")}>Mark {cur.status === "read" ? "unread" : "read"}</button><button className="text-red-400" onClick={() => remove(cur)}>Delete</button></div>
            </div>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {([["Request", cur.intent === "quote" ? "Customised quotation" : cur.intent === "sample" ? "Free sample / feasibility note" : ""], ["Company", cur.company], ["Country", cur.country ? (COUNTRY_NAME[cur.country] || cur.country) : ""], ["Phone", cur.phone ? `${cur.phone}` : ""], ["Preferred contact", cur.preferredContact || ""], ["Visitor timezone", cur.tz || ""], ["Service", cur.service || ""], ["Project type", cur.projectType], ["Division", cur.division], ["Budget", cur.budget ? cur.budget + (cur.currency ? ` (${cur.currency})` : "") : ""], ["Timeline", cur.timeline], ["Received", formatDateTime(cur.createdAt)], ["Auto-reply", cur.autoReply ? `Sent ${formatDateTime(cur.autoReply.at)}${cur.autoReply.ai ? " (AI-written)" : " (standard text)"}` : ""], ["Status", cur.status]] as const).map(([k, v]) => v ? <div key={k}><dt className="label">{k}</dt><dd>{v}</dd></div> : null)}
            </dl>
            <p className="label mt-6">Message</p>
            {cur.visitor && <p className="mb-3 border border-paper/15 bg-paper/5 p-2.5 text-xs text-paper/70" data-testid="inq-visitor">Visit context (approximate, from visitors who accepted statistics): {placeName({ country: cur.visitor.country, regionName: cur.visitor.regionName, city: cur.visitor.city })} · came from {cur.visitor.source} · landed on {cur.visitor.landing || "—"} · {cur.visitor.pages} page{cur.visitor.pages === 1 ? "" : "s"} over {cur.visitor.visits} visit{cur.visitor.visits === 1 ? "" : "s"} · {cur.visitor.daysToContact === 0 ? "contacted on the first day" : `contacted ${cur.visitor.daysToContact} days after the first visit`}</p>}
            <p className="whitespace-pre-wrap text-sm text-paper/85">{cur.message}</p>
            {cur.files?.length > 0 && (<><p className="label mt-6">Attachments</p><ul className="space-y-1 text-sm">{cur.files.map((f) => <li key={f.publicId}><a className="text-forge hover:underline" href={f.url} target="_blank" rel="noopener noreferrer">{f.name || f.publicId} ({formatBytes(f.bytes)})</a></li>)}</ul></>)}
            <p className="label mt-8">Reply by email</p>
            {cur.replies?.map((r) => <div key={r.at} className="mt-2 border border-paper/15 bg-ink-800 p-3 text-sm"><p className="text-[11px] text-paper/50">You · {formatDateTime(r.at)} · emailed to {cur.email}</p><p className="mt-1 whitespace-pre-wrap">{r.text}</p></div>)}
            <textarea className="field mt-3" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Write your reply to ${cur.name}…`} />
            <div className="mt-2 flex flex-wrap items-center gap-3"><button className="btn-primary !py-2" disabled={sending || !reply.trim()} onClick={sendReply}>{sending ? "Sending…" : "Send reply by email"}</button><span className="text-xs text-paper/50">Sent to {cur.email}. If they turned on notifications, their phone or browser is notified too.</span></div>
          </article>
        ) : <div className="hidden border border-dashed border-paper/20 p-10 text-center text-sm text-paper/45 lg:block">Select an inquiry</div>}
      </div>
      {toast.el}
    </>
  );
}
