import { fitDescription, fitTitle } from "@/lib/seo-title";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Chips, CtaBand, FaqList, SectionHead } from "@/components/Blocks";
import JsonLd from "@/components/JsonLd";
import PostCard from "@/components/PostCard";
import { getPublishedPosts } from "@/lib/db";
import { DIVISION_MAP } from "@/lib/divisions";
import { breadcrumbLd, faqLd, serviceLandingLd } from "@/lib/jsonld";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";
import { SERVICE_MAP, SERVICES } from "@/lib/services";
import { EXTRAS, PROCESS_TITLES } from "@/lib/services-extra";
import RichServicePage from "@/components/cadmcp/RichServicePage";
import { RICH_MAP } from "@/lib/cadmcp/services";
import { LANDING_MAP } from "@/lib/landing-pages";
import { HUB_FOR_SERVICE } from "@/lib/services-hub";

type Params = { params: Promise<{ slug: string }> };

// Built once and refreshed every 5 minutes instead of rendering on every visit (saves server CPU).
export const revalidate = 300;
export const generateStaticParams = () => SERVICES.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const s = SERVICE_MAP[(await params).slug];
  if (!s) return {};
  return {
    title: { absolute: fitTitle(s.metaTitle) },
    description: s.metaDescription,
    alternates: { canonical: `/services/${s.slug}` },
    openGraph: { title: s.metaTitle, description: s.metaDescription, url: `/services/${s.slug}`, images: [DEFAULT_OG_IMAGE] },
    twitter: { card: "summary_large_image", title: s.metaTitle, description: s.metaDescription, images: [DEFAULT_OG_IMAGE.url] },
  };
}

export default async function ServicePage({ params }: Params) {
  const s = SERVICE_MAP[(await params).slug];
  if (!s) notFound();
  const d = DIVISION_MAP[s.division];
  const posts = await getPublishedPosts();
  if (RICH_MAP[s.slug]) return <RichServicePage s={RICH_MAP[s.slug]} posts={posts} />;
  const articles = [...posts.filter((p) => p.service === s.slug), ...posts.filter((p) => p.service !== s.slug && p.division === s.division)].slice(0, 3);
  const others = SERVICES.filter((x) => x.slug !== s.slug && x.division === s.division);
  const x = EXTRAS[s.slug];
  const hub = LANDING_MAP[HUB_FOR_SERVICE[s.slug]];
  const faqs = s.faqs.map((f, i) => ({ id: `${s.slug}-${i}`, question: f.q, answer: f.a, order: i, enabled: true }));

  return (
    <>
      <JsonLd data={[serviceLandingLd(s), faqLd(faqs), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: s.name, path: `/services/${s.slug}` }])]} />
      <section className="bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-slate-400"><Link href="/" className="hover:text-blue-400">Home</Link> / <Link href="/services" className="hover:text-blue-400">Services</Link> / {s.name}</p>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-blue-400">{d.name}</p>
          {hub && <p className="mt-2 text-sm text-slate-300">Part of <Link href={`/${hub.slug}`} className="font-medium text-blue-400 hover:underline">{hub.name}</Link> · <Link href="/services" className="font-medium text-blue-400 hover:underline">All services</Link></p>}
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">{s.h1}</h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-300">{s.intro}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href={`/contact?division=${s.division}`} className="rounded-full bg-blue-500 px-7 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-blue-400">Ask about this service</Link>
                      </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Features and what we can do" title={`${s.name}: what you get`} />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">{s.build.map((b) => <li key={b} className="flex gap-3 rounded-xl border border-stone-200 p-4 text-stone-700"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" aria-hidden />{b}</li>)}</ul>
        <div className="mt-12 rounded-2xl bg-stone-50 p-6">
          <h2 className="font-display text-xl font-semibold text-stone-900">This is a good fit if…</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-stone-700">{s.fit.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
        <div className="mt-6 rounded-2xl border border-stone-200 p-6">
          <h2 className="font-display text-xl font-semibold text-stone-900">Typical uses</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-stone-700">{x.useCases.map((u) => <li key={u}>{u}</li>)}</ul>
        </div>
      </section>

      {s.slug === "sketchup-dynamic-components-development" && (
        <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-stone-200 p-6">
            <h2 className="font-display text-xl font-semibold text-stone-900">Kitchen, House Cabinet and Furniture Components</h2>
            <p className="mt-3 text-stone-700">We also build SketchUp Dynamic Components for kitchens, house cabinets and furniture, so you can resize and configure a piece without redrawing it.</p>
            <p className="mt-3 text-stone-700">A dynamic component carries its own rules. Change the width, height or depth and the doors, drawers, shelves, panels and gaps follow, so one well-built model replaces dozens of near-identical copies. This suits kitchen designers, cabinet makers, joinery workshops, furniture makers and interior designers who reuse the same pieces in different sizes.</p>
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-stone-700">
              <li>Kitchen base units, wall units, tall units, corner units and drawer stacks that resize and keep their proportions</li>
              <li>House cabinets and built-ins such as wardrobes, vanities, shelving, TV units and storage</li>
              <li>Furniture such as tables, beds, chairs, desks and shelving, with options for size, material, handle and finish</li>
              <li>Options you can switch from the Component Options window, plus part names and sizes that can feed cut lists and material reports</li>
            </ul>
            <p className="mt-4 text-stone-700">Tell us the pieces you use most and the sizes you work to, and we will say what can be made adjustable and what is better kept fixed.</p>
            <div className="mt-5"><Chips items={["SketchUp dynamic components", "kitchen cabinet components", "house cabinet design", "furniture components", "parametric cabinets", "resizable SketchUp models", "cabinet configurator", "component options", "cut list ready parts", "joinery and woodwork"]} /></div>
          </div>
        </section>
      )}

      <section className="border-y border-stone-200 bg-stone-50 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHead eyebrow="How it works" title="A simple process, no surprises" />
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{x.process.map((text, i) => <li key={i}><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">{i + 1}</span><h3 className="mt-3 font-display text-lg font-semibold text-stone-900">{PROCESS_TITLES[i]}</h3><p className="mt-1 text-sm leading-relaxed text-stone-600">{text}</p></li>)}</ol>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600">Technologies we use for this</h2>
        <div className="mt-4"><Chips items={s.tech} /></div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead eyebrow="FAQ" title={`${s.name}: common questions`} />
        <div className="mt-8"><FaqList faqs={faqs} /></div>
      </section>

      {articles.length > 0 && (
        <section className="bg-stone-50 py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-700">From the blog</p><div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{articles.map((p) => <PostCard key={p.id} p={p} />)}</div></div></section>
      )}

      {others.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-xl font-semibold text-stone-900">Related services</h2>
          <ul className="mt-4 flex flex-wrap gap-3">{others.map((o) => <li key={o.slug}><Link href={`/services/${o.slug}`} className="rounded-full border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:border-blue-500 hover:text-blue-700">{o.name}</Link></li>)}<li><Link href="/services" className="rounded-full border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:border-blue-500 hover:text-blue-700">All services →</Link></li></ul>
        </section>
      )}

      <CtaBand division={s.division} title={`Need ${s.name.toLowerCase()}?`} sub={x.cta} />
    </>
  );
}
