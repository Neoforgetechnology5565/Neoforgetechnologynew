import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/Blocks";
import JsonLd from "@/components/JsonLd";
import PostCard from "@/components/PostCard";
import { getPublishedPosts } from "@/lib/db";
import { breadcrumbLd } from "@/lib/jsonld";

const PER_PAGE = 20;
type Props = { searchParams: Promise<{ page?: string }> };
const pageOf = (v?: string) => { const n = Number(v); return Number.isInteger(n) && n >= 1 ? n : 1; };
const href = (n: number) => (n === 1 ? "/blog" : `/blog?page=${n}`);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const n = pageOf((await searchParams).page);
  return {
    title: n === 1 ? "Blog: AI, Automation & BIM Insights" : `Blog: AI, Automation & BIM Insights (page ${n})`,
    description: "Practical articles from Neo Forge Technology on computer vision, machine learning, and Revit, AutoCAD and SketchUp plugin development.",
    alternates: { canonical: href(n), types: { "application/rss+xml": "/feed.xml" } },
  };
}

export default async function Blog({ searchParams }: Props) {
  const all = await getPublishedPosts(), pages = Math.max(1, Math.ceil(all.length / PER_PAGE)), n = pageOf((await searchParams).page);
  if (n > pages) notFound();
  const posts = all.slice((n - 1) * PER_PAGE, n * PER_PAGE);
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Blog", path: href(n) }])} />
      <section className="bg-slate-950 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-slate-400"><Link href="/" className="hover:text-blue-400">Home</Link><span>/</span><span className="text-slate-200">Blog</span></div>
          <h1 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">Insights from the engineering team</h1>
          <p className="mt-4 max-w-2xl text-slate-300">Practical notes on computer vision, AI development and CAD/BIM plugin development.</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {posts.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p, i) => <PostCard key={p.id} p={p} priority={i < 3} />)}</div>
          : <div className="rounded-2xl border border-dashed border-stone-300 p-16 text-center"><p className="font-display text-xl text-stone-400">Articles are coming soon.</p></div>}
        {pages > 1 && (
          <nav aria-label="Blog pages" className="mt-12 flex flex-wrap items-center justify-center gap-2" data-testid="pagination">
            {n > 1 ? <Link href={href(n - 1)} rel="prev" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-blue-600 hover:text-blue-700" data-testid="prev">← Previous</Link> : <span className="rounded-full border border-stone-200 px-4 py-2 text-sm text-stone-300" aria-disabled>← Previous</span>}
            {Array.from({ length: pages }, (_, i) => i + 1).map((k) => k === n
              ? <span key={k} aria-current="page" className="rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white">{k}</span>
              : <Link key={k} href={href(k)} className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-blue-600 hover:text-blue-700">{k}</Link>)}
            {n < pages ? <Link href={href(n + 1)} rel="next" className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-blue-600 hover:text-blue-700" data-testid="next">Next →</Link> : <span className="rounded-full border border-stone-200 px-4 py-2 text-sm text-stone-300" aria-disabled>Next →</span>}
          </nav>
        )}
        {all.length > 0 && <p className="mt-4 text-center text-xs text-stone-500">Showing {(n - 1) * PER_PAGE + 1}–{(n - 1) * PER_PAGE + posts.length} of {all.length} articles</p>}
      </section>
      <CtaBand title="Have a project in mind?" />
    </>
  );
}
