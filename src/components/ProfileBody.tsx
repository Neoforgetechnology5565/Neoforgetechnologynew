import type { ProfileContent, ProfileLink } from "@/lib/profile";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const H = ({ children }: { children: React.ReactNode }) => <h4 className="font-display text-base font-semibold text-stone-900">{children}</h4>;
const GROUPS: [ProfileLink["group"], string][] = [["professional", "Professional profiles"], ["social", "Social media"], ["publication", "Publications & blog"], ["media", "Media mentions"]];

/** Full profile of the person, rendered inside the About-page team card (never as its own page). */
export default function ProfileBody({ p }: { p: ProfileContent }) {
  const learning = [...p.learning, p.community].filter((c) => c.resources.length);
  return (
    <div className="grid gap-8 text-sm text-stone-600">
      <section aria-labelledby="pf-overview" className="grid gap-6 md:grid-cols-[200px_1fr]">
        <div>
          {p.photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photos[0].src} alt={p.photos[0].alt} width={400} height={500} loading="lazy" className="aspect-[4/5] w-full max-w-[220px] rounded-xl object-cover object-top" />
          ) : (
            <div aria-hidden className="flex aspect-[4/5] w-full max-w-[220px] items-center justify-center rounded-xl bg-stone-100 font-display text-5xl font-semibold text-stone-500">OL</div>
          )}
          {p.photos[0]?.caption && <p className="mt-2 text-xs text-stone-500">{p.photos[0].caption}</p>}
        </div>
        <div className="space-y-3">
          <h3 id="pf-overview" className="font-display text-xl font-semibold text-stone-900">{p.fullName} <span className="text-stone-500">({p.professionalName})</span></h3>
          <p className="font-medium text-stone-700">{p.position} · {p.company}</p>
          <p className="leading-relaxed">{p.intro}</p>
          <div className="flex flex-wrap gap-2">{p.interests.map((i) => <span key={i} className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">{i}</span>)}</div>
          <p className="leading-relaxed">{p.divisionRole}</p>
          <p className="leading-relaxed">{p.businessAssociation}</p>
        </div>
      </section>

      <section aria-label="Technical responsibilities"><H>Technical responsibilities</H>
        <ul className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">{p.responsibilities.map((r) => <li key={r} className="flex gap-2"><span aria-hidden className="text-blue-600">•</span>{r}</li>)}</ul>
        <p className="mt-3 rounded-lg bg-stone-50 p-3 text-xs leading-relaxed">{p.coordinationNote}</p>
      </section>

      <section aria-label="Areas of expertise"><H>Areas of expertise</H>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">{p.skills.map((g) => (
          <div key={g.title} className="rounded-xl border border-stone-200 p-4"><p className="font-semibold text-stone-800">{g.title}</p>
            <ul className="mt-2 space-y-1 text-xs">{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>))}</div>
        <p className="mt-2 text-xs text-stone-500">{p.skillsNote}</p>
      </section>

      {learning.length > 0 && (
        <section aria-label={p.learningHeading}><H>{p.learningHeading}</H>
          <p className="mt-2 leading-relaxed">{p.learningIntro}</p>
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">{p.learningDisclaimer}</p>
          <div className="mt-4 space-y-6">{learning.map((c) => (
            <div key={c.code + c.title}><p className="text-xs font-semibold uppercase tracking-wider text-blue-700">{c.code}. {c.title}</p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{c.resources.map((r) => (
                <li key={r.url} className="flex gap-3 rounded-xl border border-stone-200 p-3">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-100 font-display text-sm font-semibold text-stone-600">{r.name.charAt(0).toUpperCase()}</span>
                  <div className="min-w-0"><a href={r.url} {...ext} className="font-semibold text-stone-900 underline-offset-2 hover:underline">{r.name}<span className="sr-only"> (opens in a new tab)</span></a>
                    <p className="text-xs">{r.description}</p></div>
                </li>))}</ul></div>))}</div>
        </section>
      )}

      <section aria-label="Professional background"><H>Professional background</H>
        <div className="mt-3 flex flex-wrap gap-2">{p.background.map((b) => <span key={b} className="rounded-full border border-stone-200 px-3 py-1 text-xs">{b}</span>)}</div>
        <p className="mt-3 leading-relaxed">{p.backgroundNote}</p>
      </section>

      {(p.books.length > 0 || p.publications.length > 0 || p.projects.length > 0) && (
        <section aria-label="Books and publications"><H>Books &amp; publications</H>
          {p.books.map((b) => (
            <div key={b.title} className="mt-3 rounded-xl border border-stone-200 p-4"><p className="font-semibold text-stone-900">{b.title} <span className="font-normal text-stone-500">by {b.author}</span></p>
              <p className="text-xs">{b.description}</p>
              <ul className="mt-2 flex flex-wrap gap-2">{b.links.map((l) => <li key={l.url}><a href={l.url} {...ext} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100">Amazon {l.region}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul></div>))}
          {[...p.publications, ...p.projects].length > 0 && <ul className="mt-3 space-y-1">{[...p.publications, ...p.projects].map((x) => <li key={x.url}><a href={x.url} {...ext} className="font-semibold text-blue-700 hover:underline">{x.title}</a> {x.note && <span className="text-xs">— {x.note}</span>}</li>)}</ul>}
        </section>
      )}

      <section aria-label="Online profiles"><H>Online profiles</H>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">{GROUPS.map(([g, title]) => { const ls = p.links.filter((l) => l.group === g); return ls.length ? (
          <div key={g}><p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{title}</p>
            <ul className="mt-2 space-y-1">{ls.map((l) => <li key={l.url}><a href={l.url} {...ext} className="font-semibold text-blue-700 hover:underline">{l.label}<span className="sr-only"> (opens in a new tab)</span></a> <span className="text-xs">— {l.note}</span></li>)}</ul></div>) : null; })}</div>
        <p className="mt-2 text-xs text-stone-500">{p.linksNote}</p>
      </section>

      {p.photos.length > 1 && (
        <section aria-label="Photographs"><H>Photographs</H>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{p.photos.map((ph) => (
            <li key={ph.src}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={ph.src} alt={ph.alt} loading="lazy" width={400} height={500} className="aspect-[4/5] w-full rounded-lg object-cover object-top" />{ph.caption && <p className="mt-1 text-xs text-stone-500">{ph.caption}</p>}</li>))}</ul>
        </section>
      )}
    </div>
  );
}
