"use client";
import { useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { Card, PageTitle, useToast } from "@/components/admin/ui";

interface Sub { id: string; email: string; active: boolean; source: string; createdAt: number; token: string }

export default function Subscribers() {
  const [items, setItems] = useState<Sub[]>([]);
  const toast = useToast();
  const load = () => api<{ items: Sub[] }>("/api/admin/subscribers").then((r) => setItems(r.items)).catch(toast.err);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const active = items.filter((s) => s.active);
  const csv = () => {
    const origin = window.location.origin;
    const rows = [["email", "source", "subscribed", "unsubscribe_link"], ...active.map((s) => [s.email, s.source, new Date(s.createdAt).toISOString().slice(0, 10), `${origin}/unsubscribe?i=${s.id}&t=${s.token}`])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "newsletter-subscribers.csv"; a.click();
  };
  return (
    <>
      <PageTitle title="Newsletter subscribers" />
      <Card className="space-y-4">
        <p className="text-sm text-paper/70">{active.length} active · {items.length - active.length} unsubscribed. People tick a consent box in the website footer. The site does not send newsletters itself: export the list and send from your own email tool, and put each person’s unsubscribe link (in the CSV) in every email.</p>
        <button className="btn-primary !py-2" onClick={csv} disabled={!active.length}>Download active subscribers (CSV)</button>
        <ul className="divide-y divide-paper/10 text-sm">{items.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 py-2"><span className={s.active ? "" : "text-paper/40 line-through"}>{s.email} <span className="text-xs text-paper/45">· {s.source} · {new Date(s.createdAt).toLocaleDateString()}</span></span>
            <button className="text-xs text-red-400" onClick={() => confirm(`Delete ${s.email}?`) && api(`/api/admin/subscribers?id=${s.id}`, "DELETE").then(load).catch(toast.err)}>Delete</button></li>))}
          {!items.length && <li className="py-2 text-paper/50">No subscribers yet.</li>}</ul>
      </Card>
      {toast.el}
    </>
  );
}
