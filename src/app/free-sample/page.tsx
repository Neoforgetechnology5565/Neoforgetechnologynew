import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Free Sample & Feasibility Note",
  description: "Send one drawing, scan, image set or workflow description and get a short written feasibility note from Neo Forge Technology.",
  alternates: { canonical: "/free-sample" },
};

const STEPS = [
  ["Send one sample", "A drawing or model, a point cloud or image set, a short video, or a written description of the workflow you want automated."],
  ["We review it", "An engineer reads it and checks whether the task is realistic with computer vision, AI or CAD/BIM automation."],
  ["You get a short note", "A written feasibility note: what is possible, the approach we would take, the main risks, and a rough effort range if it makes sense."],
];

export default function FreeSample() {
  return (
    <>
      <section className="bg-slate-950 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-400">Free sample</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Get a free feasibility note</h1>
          <p className="mt-4 max-w-2xl text-slate-300">Not sure whether your idea is practical? Send one real sample and we will tell you honestly what can be built, how, and what to watch out for. There is no obligation to hire us afterwards.</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
        <div>
          <ol className="space-y-6">{STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">{i + 1}</span><div><p className="font-semibold text-stone-900">{t}</p><p className="mt-1 text-sm text-stone-600">{d}</p></div></li>))}</ol>
          <p className="mt-8 rounded-xl bg-stone-50 p-4 text-xs leading-relaxed text-stone-600">The note is a written assessment, not a finished solution or a guarantee of results. Your files are used only to prepare the note. Please do not send confidential material you are not allowed to share. We aim to reply within a few working days; the time depends on the sample.</p>
        </div>
        <div id="inquiry" className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <ContactForm initialIntent="sample" defaultMessage={"What I would like assessed:\n\nThe sample I am attaching (or a link to it):\n\nWhat a good result would look like:"} />
        </div>
      </div>
    </>
  );
}
