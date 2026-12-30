import Link from "next/link";
import { CtaBand, SectionHead } from "@/components/Blocks";
import { AI_DEMOS, CV_DISCLAIMER, CV_ONLY_DEMOS } from "@/lib/cv-demos";

/** Computer Vision & AI portfolio: interactive demo cards. Demos are released one at a time. */
export default function CvDemoCenter({ children, kind = "computer-vision" }: { children?: React.ReactNode; kind?: "computer-vision" | "ai-development" }) {
  const ai = kind === "ai-development", demos = ai ? AI_DEMOS : CV_ONLY_DEMOS, words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty", "Twenty-one", "Twenty-two", "Twenty-three", "Twenty-four", "Twenty-five", "Twenty-six", "Twenty-seven", "Twenty-eight", "Twenty-nine", "Thirty"];
  return (
    <>
      <section className="bg-slate-950 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-400">{ai ? "AI Development · Sample works" : "Computer Vision · Sample works"}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">{ai ? "AI you can try." : "Computer vision you can try."}</h1>
          <p className="mt-4 max-w-2xl text-slate-300">{ai ? "Working demonstrations of the AI systems we build." : "Working demonstrations of the vision systems we build."} Each one says plainly what it runs: real model inference on your own clip, reference annotations on a synthetic sample, or a planned feature. Nothing is passed off as something it is not.</p>
          <p className="mt-4 max-w-2xl rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-200">{CV_DISCLAIMER}</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Sample works" title="Interactive demonstrations">{words[demos.length] ?? demos.length} demonstrations. Each opens a working application that runs real models or real calculations through its own small Python service; without that service the app says so and shows nothing. Every demo page lists what is implemented and what is only a labelled preview.</SectionHead>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {demos.map((d, i) => (
            <li key={d.slug} id={d.slug} className="flex scroll-mt-24 flex-col rounded-2xl border border-stone-200 bg-white p-6">
              <img src={`/covers/card/${d.slug}.jpg`} alt={`${d.title} cover image`} width={1200} height={675} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="-mx-6 -mt-6 mb-5 aspect-[16/9] w-[calc(100%+3rem)] max-w-none rounded-t-2xl bg-slate-900 object-cover" />
              <div className="flex items-center justify-between"><span className="font-display text-2xl font-semibold text-blue-600">{d.no}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${d.status === "live" ? "bg-blue-50 text-blue-700" : "bg-stone-100 text-stone-500"}`}>{d.status === "live" ? "Interactive demo ready" : "In development"}</span></div>
              <h2 className="mt-3 font-display text-xl font-semibold text-stone-900">{d.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{d.problem}</p>
              <ul className="mt-4 flex flex-wrap gap-1.5">{d.tags.map((t) => <li key={t} className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-600">{t}</li>)}</ul>
              <div className="mt-6 flex flex-1 flex-wrap items-end gap-2">
                {d.status === "live"
                  ? <><Link href={`/ai-demos/${d.slug}/app`} className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600">Launch Interactive Demo</Link>
                    <Link href={`/ai-demos/${d.slug}`} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-blue-600 hover:text-blue-700">View Features</Link></>
                  : <span className="rounded-full bg-stone-100 px-4 py-2 text-sm font-medium text-stone-400" aria-disabled>Demo coming soon</span>}
                <Link href={`/contact?division=${kind}`} className="rounded-full px-2 py-2 text-sm font-medium text-blue-700 hover:underline">Request Similar Software</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {children}
      <CtaBand division={kind} title={ai ? "Need an AI system for your data?" : "Need a vision system for your site or product?"} sub={ai ? "Tell us what data you have and what decision it should support. We will reply with an honest view of what is feasible." : "Tell us what you want to detect or measure. We will reply with an honest view of what is feasible."} />
    </>
  );
}
