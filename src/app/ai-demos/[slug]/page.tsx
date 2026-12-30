import { fitDescription, fitTitle } from "@/lib/seo-title";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/Blocks";
import { CV_DEMOS, CV_DISCLAIMER, CV_MAP, isAiDevSlug, portfolioFor } from "@/lib/cv-demos";

type Params = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => CV_DEMOS.map((d) => ({ slug: d.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const d = CV_MAP[(await params).slug];
  if (!d) return {};
  const img = { url: `/covers/card/${d.slug}.jpg`, width: 1200, height: 675, alt: `${d.title} cover image` };
  const title = fitTitle(`${d.title} demo`), description = fitDescription(d.problem);
  return { title: { absolute: title }, description, alternates: { canonical: `/ai-demos/${d.slug}` }, openGraph: { title, description, url: `/ai-demos/${d.slug}`, images: [img] }, twitter: { card: "summary_large_image", title, description, images: [img.url] } };
}

export default async function CvDemoPage({ params }: Params) {
  const d = CV_MAP[(await params).slug];
  if (!d) notFound();
  return (
    <>
      <section className="bg-slate-950 py-16 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-slate-400"><Link href={portfolioFor(d.slug).href} className="hover:text-blue-400">{portfolioFor(d.slug).label.replace(" portfolio", "")} demos</Link> / {d.no}</p>
          <h1 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">{d.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">{d.problem}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {d.status === "live" ? <Link href={`/ai-demos/${d.slug}/app`} className="rounded-full bg-blue-500 px-7 py-3.5 text-sm font-semibold text-slate-950 hover:bg-blue-400">Launch Interactive Demo</Link>
              : <span className="rounded-full border border-slate-600 px-7 py-3.5 text-sm font-semibold text-slate-400">Demo in development</span>}
            <Link href={portfolioFor(d.slug).contact} className="rounded-full border border-slate-600 px-7 py-3.5 text-sm font-semibold hover:border-blue-400">Request Similar Software</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        {d.features.length > 0 && <>
          <h2 className="font-display text-2xl font-semibold text-stone-900">What you can do in the demo</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">{d.features.map((f) => <li key={f} className="flex gap-3 rounded-xl border border-stone-200 p-4 text-stone-700"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" aria-hidden />{f}</li>)}</ul>
        </>}
        <h2 className="mt-12 font-display text-xl font-semibold text-stone-900">Technology focus</h2>
        <ul className="mt-3 flex flex-wrap gap-2">{d.tags.map((t) => <li key={t} className="rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-600">{t}</li>)}</ul>
        <h2 className="mt-12 font-display text-xl font-semibold text-stone-900">What it really does, and does not do</h2>
        <p className="mt-3 text-stone-700">{d.honest}</p>
        <p className="mt-10 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{CV_DISCLAIMER}</p>
      </section>
      <CtaBand division={isAiDevSlug(d.slug) ? "ai-development" : "computer-vision"} />
    </>
  );
}
