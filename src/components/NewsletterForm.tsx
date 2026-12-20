"use client";
import Link from "next/link";
import { useState } from "react";

export default function NewsletterForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setState("sending");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.get("email"), website: f.get("website"), consent: f.get("consent") === "on", source: "footer" }) }).catch(() => null);
    if (res?.ok) setState("done"); else { setState("idle"); setError((await res?.json().catch(() => null))?.error || "Could not subscribe. Please try again."); }
  }
  if (state === "done") return <p className="text-sm text-slate-300" role="status" data-testid="news-done">Thank you — you are subscribed. You can unsubscribe at any time from the link in each email.</p>;
  return (
    <form onSubmit={submit} className="max-w-md" data-testid="newsletter" aria-label="Newsletter signup">
      <label htmlFor="news-email" className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">Occasional updates by email</label>
      <div className="mt-2 flex gap-2">
        <input id="news-email" name="email" type="email" required autoComplete="email" placeholder="you@company.com" className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white" />
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <button disabled={state === "sending"} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60">Subscribe</button>
      </div>
      <label className="mt-2 flex items-start gap-2 text-xs text-slate-400"><input name="consent" type="checkbox" required className="mt-0.5" /> I agree to receive occasional emails from Neo Forge Technology and can unsubscribe at any time. See the <Link href="/privacy" className="underline">privacy policy</Link>.</label>
      {error && <p className="mt-2 text-xs text-red-400" role="alert">{error}</p>}
    </form>
  );
}
