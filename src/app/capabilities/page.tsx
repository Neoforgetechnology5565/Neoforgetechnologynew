import type { Metadata } from "next";
import Link from "next/link";
import { DIVISIONS } from "@/lib/divisions";
import { getContactSettings } from "@/lib/db";
import PrintButton from "./PrintButton";

export const metadata: Metadata = {
  title: "Capabilities Overview",
  description: "A one-page overview of what Neo Forge Technology builds in computer vision, CAD/BIM software and AI development — download as PDF.",
  alternates: { canonical: "/capabilities" },
};

export default async function Capabilities() {
  const c = await getContactSettings();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 print:max-w-none print:py-0">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-stone-600">Share this overview with your team or procurement.</p>
        <div className="flex gap-3"><a href="/neoforge-capabilities.pdf" download className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Download PDF</a><PrintButton /></div>
      </div>
      <header className="border-b border-stone-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-700">Capabilities overview</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-stone-900">Neo Forge Technology</h1>
        <p className="mt-3 text-stone-600">A software engineering company building computer vision systems, CAD/BIM plugins and engineering software, and practical AI applications.</p>
      </header>
      {DIVISIONS.map((d) => (
        <section key={d.slug} className="mt-8 break-inside-avoid">
          <p className="text-xs font-semibold text-blue-700">{d.code}</p>
          <h2 className="font-display text-2xl font-semibold text-stone-900">{d.name}</h2>
          <p className="mt-2 text-sm text-stone-600">{d.intro}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">{d.groups.map((g) => (
            <div key={g.title} className="rounded-lg border border-stone-200 p-4"><p className="text-sm font-semibold text-stone-800">{g.title}</p>
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-stone-600">{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>))}</div>
        </section>
      ))}
      <section className="mt-10 break-inside-avoid rounded-xl bg-stone-50 p-6">
        <h2 className="font-display text-xl font-semibold text-stone-900">How to start</h2>
        <p className="mt-2 text-sm text-stone-600">Send one sample (a drawing, scan, image set or workflow description) for a free written feasibility note, or describe your project for a quotation. Pricing is project-based and depends on scope; see the pricing page for the guide.</p>
        <ul className="mt-3 space-y-1 text-sm text-stone-700">
          <li>Website: www.neoforgetechnologies.com</li>
          {c.email && <li>Email: {c.email}</li>}
          {c.phone && <li>Phone: {c.phone}</li>}
          {c.location && <li>Location: {c.location}</li>}
        </ul>
        <p className="mt-3 text-xs text-stone-500 print:hidden"><Link href="/free-sample" className="text-blue-700 underline">Request a free sample</Link> · <Link href="/contact" className="text-blue-700 underline">Start a project</Link></p>
      </section>
    </div>
  );
}
