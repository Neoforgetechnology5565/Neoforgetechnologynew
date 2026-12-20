import Link from "next/link";
import type { Metadata } from "next";
import { Chips, CtaBand, FaqList, SectionHead } from "@/components/Blocks";
import JsonLd from "@/components/JsonLd";
import { faqLd, personLd } from "@/lib/jsonld";
import ProfileCard from "@/components/ProfileCard";
import ProfileBody from "@/components/ProfileBody";
import { DIVISIONS, WHY_US } from "@/lib/divisions";
import { getAbout, getFaqs, getProfile } from "@/lib/db";
import { TEAM } from "@/lib/team";

export const metadata: Metadata = {
  title: "About",
  description: "Neo Forge Technology is a software engineering company spanning AI, computer vision and CAD/BIM engineering technology.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const [about, faqs, profile] = await Promise.all([getAbout(), getFaqs(), getProfile()]);
  return (
    <>
      {faqs.length > 0 && <JsonLd data={faqLd(faqs)} />}
      {profile.schemaEnabled && <JsonLd data={personLd(profile)} />}
      <section className="bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-400">About</p>
          <h1 className="mt-3 max-w-4xl font-display text-4xl font-semibold sm:text-6xl">{about.headline}</h1>
          <p className="mt-6 max-w-2xl whitespace-pre-line text-lg text-slate-300">{about.description}</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div><p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-700">Approach</p><p className="mt-4 whitespace-pre-line leading-relaxed text-stone-600">{about.approach}</p></div>
        <div><p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-700">Where we work</p><div className="mt-4"><Chips items={about.capabilities} /></div></div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8" aria-label="Working with international clients">
        <div className="rounded-2xl border border-stone-200 bg-white p-7 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-700">Working with clients abroad</p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-600">We work with clients remotely. You can send an inquiry from any country, choose how you would like to be contacted, and receive a written quotation in US dollars. We do not operate offices outside the location shown on our contact page.</p>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm"><Link href="/how-we-work" className="font-semibold text-blue-700 underline">How we work</Link><Link href="/pricing" className="font-semibold text-blue-700 underline">Pricing and quotations</Link></p>
        </div>
      </section>
      <section className="bg-white py-20" aria-label="Our team" id="team">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead eyebrow="Our team" title="The people leading the work." />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((m) => {
              const top = (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">{m.department}</p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-stone-900">{m.name}</h3>
                  <p className="text-sm font-medium text-stone-700">{m.title}</p>
                  <dl className="mt-4 grid grid-cols-[96px_1fr] gap-y-1 text-xs text-stone-600">
                    <dt className="font-semibold text-stone-500">Level</dt><dd>{m.level}</dd>
                    <dt className="font-semibold text-stone-500">Reports to</dt><dd>{m.reportsTo}</dd>
                    <dt className="font-semibold text-stone-500">Company</dt><dd>{m.company}</dd>
                  </dl>
                  <p className="mt-4 text-sm leading-relaxed text-stone-600">{m.overview}</p>
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-semibold text-blue-700">Key responsibilities ({m.responsibilities.length})</summary>
                    <ol className="mt-2 list-decimal space-y-1 pl-5 text-stone-600">{m.responsibilities.map((r) => <li key={r}>{r}</li>)}</ol>
                  </details>
                </>
              );
              // Only Lukado's card has an expandable profile: the designation line is the toggle.
              if (m.hasProfile) return <ProfileCard key={m.name} designation={m.designation} top={top} profile={<ProfileBody p={profile} />} />;
              return (
                <article key={m.name} className="flex flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm" data-testid="team-card">
                  {top}
                  <p className="mt-auto border-t border-stone-100 pt-4 text-xs font-semibold text-stone-500">Official designation: <span className="text-stone-800">{m.designation}</span></p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section className="bg-stone-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead eyebrow="Three divisions" title="Focused depth in each area." />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {DIVISIONS.map((d) => (<Link key={d.slug} href={`/${d.slug}`} className="rounded-2xl border border-stone-200 bg-white p-7 transition hover:border-blue-400 hover:shadow-lg"><p className="text-xs font-semibold text-blue-600">{d.code}</p><h3 className="mt-2 font-display text-xl font-semibold">{d.name}</h3><p className="mt-2 text-sm text-stone-500">{d.tagline}</p></Link>))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Why Neo Forge Technology" title="What you can expect." />
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {WHY_US.map((w) => (<div key={w.title}><div className="h-1 w-10 rounded-full bg-blue-500" /><h3 className="mt-4 font-display text-lg font-semibold">{w.title}</h3><p className="mt-2 text-sm text-stone-500">{w.body}</p></div>))}
        </div>
      </section>
      {faqs.length > 0 && <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8"><SectionHead eyebrow="FAQ" title="Frequently asked questions" /><div className="mt-8"><FaqList faqs={faqs} /></div></section>}
      <CtaBand title="Let's talk about your project." />
    </>
  );
}
