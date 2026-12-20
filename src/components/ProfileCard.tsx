"use client";
import { useId, useState, type ReactNode } from "react";

/**
 * The Lukado team card. The "Official designation" line is the toggle: it opens the person's profile inline, inside this card.
 * The profile stays in the DOM while closed (hidden attribute) so it remains readable by search engines and assistive tech once opened.
 */
export default function ProfileCard({ designation, top, profile, testId = "team-card" }: { designation: string; top: ReactNode; profile: ReactNode; testId?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <article id="lukado-profile-card" className={`flex flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm ${open ? "md:col-span-2 lg:col-span-3" : ""}`} data-testid={testId} data-open={open}>
      {top}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        data-testid="profile-toggle"
        className="mt-auto flex w-full flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4 text-left text-xs font-semibold text-stone-500 hover:text-stone-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <span>Official designation: <span className="text-blue-700 underline decoration-dotted underline-offset-2">{designation}</span></span>
        <span aria-hidden className="text-blue-700">{open ? "Hide profile ▲" : "View profile ▼"}</span>
      </button>
      <div id={id} hidden={!open} className="mt-5 border-t border-stone-100 pt-6" data-testid="profile-body">{profile}</div>
    </article>
  );
}
