import Link from "next/link";
import { CtaBand, FaqList, SectionHead } from "@/components/Blocks";
import JsonLd from "@/components/JsonLd";
import PostCard from "@/components/PostCard";
import { breadcrumbLd, faqLd, serviceLandingLd } from "@/lib/jsonld";
import { inline } from "@/lib/markdown";
import type { RichSection, RichService } from "@/lib/cadmcp/services";
import type { Post } from "@/lib/types";
import Art from "./Art";

const DIAGRAMS: Record<NonNullable<RichSection["diagram"]>, { nodes: [string, string][]; guards: string[]; caption: string }> = {
  "mcp-revit": { nodes: [["AI assistant", "an MCP-compatible application"], ["MCP server", "the tools you approve"], ["Revit plugin", "uses the Revit API inside Revit"], ["Revit model", "read, and edit only if allowed"]], guards: ["Read-only by default", "Approval for changes", "Input validation", "Activity log"], caption: "Conceptual architecture. The assistant can only use the tools the server exposes." },
  "mcp-cad": { nodes: [["AI assistant", "an MCP-compatible application"], ["MCP server", "the tools you approve"], ["CAD plugin", "AutoCAD / Civil 3D .NET API"], ["Drawing data", "layers, blocks, Civil 3D objects"]], guards: ["Read-only by default", "Approval for changes", "Minimum data returned", "Activity log"], caption: "Conceptual architecture. Custom plugin and server, built on Autodesk's published APIs." },
  "bim-audit": { nodes: [["Your rules", "parameters, naming, standards"], ["Revit plugin", "checks the model"], ["Findings", "grouped, with element IDs"], ["Report", "spreadsheet, PDF or web"]], guards: ["Rules you can edit", "Preview before fixes", "Named transactions", "Not a certification"], caption: "Conceptual workflow of a BIM audit tool." },
};

function Diagram({ k }: { k: NonNullable<RichSection["diagram"]> }) {
  const d = DIAGRAMS[k];
  return (
    <figure className="mt-8 rounded-2xl border border-stone-200 bg-white p-5" data-testid="diagram">
      <ol className="grid gap-3 md:grid-cols-4">{d.nodes.map(([t, s], i) => <li key={t} className="relative rounded-xl border border-green-700/30 bg-green-50/40 p-4 text-center"><p className="font-display text-base font-semibold text-stone-900">{t}</p><p className="mt-1 text-xs text-stone-600">{s}</p>{i < d.nodes.length - 1 && <span aria-hidden className="absolute -bottom-3 left-1/2 -translate-x-1/2 text-green-700 md:-right-3.5 md:bottom-auto md:left-auto md:top-1/2 md:-translate-y-1/2 md:translate-x-0">▸</span>}</li>)}</ol>
      <ul className="mt-5 flex flex-wrap justify-center gap-2">{d.guards.map((g) => <li key={g} className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">{g}</li>)}</ul>
      <figcaption className="mt-3 text-center text-[11px] text-stone-500">{d.caption}</figcaption>
    </figure>
  );
}

function Section({ s, i }: { s: RichSection; i: number }) {
  return (
    <section id={s.id} className={`scroll-mt-20 ${i % 2 ? "bg-stone-50" : ""}`} data-testid={`sec-${s.id}`}>
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">{s.title}</h2>
        {s.paras?.map((p, k) => <p key={k} className="mt-4 max-w-3xl text-[15px] leading-relaxed text-stone-700">{inline(p, `p${i}-${k}-`)}</p>)}
        {s.diagram && <Diagram k={s.diagram} />}
        {s.bullets && <ul className="mt-5 grid gap-2 sm:grid-cols-2">{s.bullets.map((b) => <li key={b} className="flex gap-2 text-[15px] text-stone-700"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-green-700" />{b}</li>)}</ul>}
        {s.cards && <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{s.cards.map((c) => <li key={c.t} className="rounded-2xl border border-stone-200 bg-white p-5"><h3 className="font-display text-base font-semibold text-stone-900">{c.t}</h3><p className="mt-1.5 text-sm leading-relaxed text-stone-600">{c.d}</p></li>)}</ul>}
        {s.steps && <ol className="mt-6 grid gap-4 md:grid-cols-2">{s.steps.map((c, k) => <li key={c.t} className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-5"><span className="font-display text-2xl font-semibold text-green-700">{k + 1}</span><div><h3 className="font-display text-base font-semibold text-stone-900">{c.t}</h3><p className="mt-1 text-sm leading-relaxed text-stone-600">{c.d}</p></div></li>)}</ol>}
        {s.callout && <aside className="mt-8 rounded-2xl border border-amber-300/60 bg-amber-50/60 p-6" data-testid="callout"><h3 className="font-display text-lg font-semibold text-stone-900">{s.callout.title}</h3><ul className="mt-3 space-y-2">{s.callout.items.map((x) => <li key={x} className="text-sm leading-relaxed text-stone-700">{x}</li>)}</ul></aside>}
      </div>
    </section>
  );
}

export default function RichServicePage({ s, posts }: { s: RichService; posts: Post[] }) {
  const enquiry = `/contact?division=cad-bim&service=${s.slug}#inquiry`, faqs = s.faqs.map((f, i) => ({ id: `${s.slug}-${i}`, question: f.q, answer: f.a, order: i, enabled: true }));
  const articles = [...s.blogs.map((b) => posts.find((p) => p.slug === b)), ...posts.filter((p) => p.service === s.slug && !s.blogs.includes(p.slug))].filter((p): p is Post => !!p).slice(0, 6);
  return (
    <>
      <JsonLd data={[serviceLandingLd(s), faqLd(faqs), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: "CAD/BIM Development", path: "/cad-bim-development" }, { name: s.name, path: `/services/${s.slug}` }])]} />
      <section className="bg-slate-950 py-16 text-white sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-slate-400"><Link href="/" className="hover:text-blue-400">Home</Link> / <Link href="/services" className="hover:text-blue-400">Services</Link> / <Link href="/cad-bim-development" className="hover:text-blue-400">CAD/BIM Development</Link> / {s.name}</nav>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-blue-400">{s.hero.eyebrow}</p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-5xl">{s.h1}</h1>
            <p className="mt-4 text-lg text-slate-300">{s.hero.headline}</p>
            <p className="mt-3 max-w-2xl text-slate-400">{s.hero.sub}</p>
            <ul className="mt-5 space-y-1.5 text-sm text-slate-300">{s.hero.points.map((p) => <li key={p} className="flex gap-2"><span aria-hidden className="text-blue-400">✓</span>{p}</li>)}</ul>
            <div className="mt-8 flex flex-wrap gap-3"><Link href={enquiry} className="rounded-full bg-blue-500 px-7 py-3.5 text-sm font-semibold text-slate-950 hover:bg-blue-400" data-testid="cta-top">Discuss your project</Link><a href="#faq" className="rounded-full border border-slate-600 px-7 py-3.5 text-sm font-semibold hover:border-blue-400">Read the FAQs</a></div>
          </div>
          <Art kind={s.art} />
        </div>
      </section>
      <section className="border-b border-stone-200 bg-white" aria-label="Who this is for"><div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-700">Who this is for</p><ul className="mt-3 flex flex-wrap gap-2">{s.audience.map((a) => <li key={a} className="rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-700">{a}</li>)}</ul></div></section>
      {s.sections.map((x, i) => <Section key={x.id} s={x} i={i} />)}
      <section id="faq" className="scroll-mt-20 bg-white"><div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8"><SectionHead eyebrow="FAQ" title="Frequently asked questions" /><div className="mt-8"><FaqList faqs={faqs} /></div></div></section>
      {articles.length > 0 && <section className="bg-stone-50" aria-label="Related articles"><div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"><SectionHead eyebrow="Articles" title="Related blog articles" /><div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="related-blogs">{articles.map((p) => <PostCard key={p.id} p={p} />)}</div></div></section>}
      <section className="bg-white"><div className="mx-auto max-w-5xl px-4 py-10 text-sm text-stone-600 sm:px-6 lg:px-8">Also see our <Link href="/cad-bim-development" className="font-medium text-blue-700 underline">CAD/BIM development</Link> overview, <Link href="/services/revit-plugin-development" className="font-medium text-blue-700 underline">Revit plugin development</Link>, <Link href="/services/autocad-plugin-development" className="font-medium text-blue-700 underline">AutoCAD plugin development</Link> and <Link href="/services/sketchup-extension-development" className="font-medium text-blue-700 underline">SketchUp extension development</Link>.</div></section>
      <CtaBand division="cad-bim" service={s.slug} title="Tell us about your project." sub="Describe your software versions, your workflow and what you would like to automate. We will reply with an honest view of scope, approach and limits." />
    </>
  );
}
