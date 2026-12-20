"use client";
import { useEffect, useState } from "react";
import FileDrop from "@/components/FileDrop";
import { Card, Field, lines } from "@/components/admin/ui";
import { api } from "@/components/admin/api";
import type { ProfileContent, LearningCategory } from "@/lib/profile";

type Toast = { ok: (m: string) => void; err: (e: unknown) => void };
const mv = <T,>(a: T[], i: number, d: number) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j], b[i]]; return b; };

/** Admin editor for the Lukado inline profile (About page → Lukado card). */
export default function ProfileEditor({ toast }: { toast: Toast }) {
  const [p, setP] = useState<ProfileContent | null>(null);
  useEffect(() => { api<{ item: ProfileContent }>("/api/admin/content/profile").then((r) => setP(r.item)).catch(toast.err); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return null;
  const set = <K extends keyof ProfileContent>(k: K, v: ProfileContent[K]) => setP({ ...p, [k]: v });
  const txt = (k: keyof ProfileContent, label: string, rows = 0) => (
    <Field label={label}>{rows ? <textarea rows={rows} className="field" value={p[k] as string} onChange={(e) => set(k, e.target.value as never)} /> : <input className="field" value={p[k] as string} onChange={(e) => set(k, e.target.value as never)} />}</Field>
  );
  const list = (k: "interests" | "responsibilities" | "background" | "schemaKnowsAbout", label: string) => (
    <Field label={`${label} (one per line)`}><textarea rows={5} className="field" value={(p[k] as string[]).join("\n")} onChange={(e) => set(k, lines(e.target.value) as never)} /></Field>
  );
  const catEditor = (c: LearningCategory, onChange: (c: LearningCategory) => void, onRemove?: () => void) => (
    <div className="space-y-2 border border-paper/15 p-3">
      <div className="grid gap-2 sm:grid-cols-[4rem_1fr_auto]">
        <input aria-label="Code" className="field" value={c.code} onChange={(e) => onChange({ ...c, code: e.target.value })} />
        <input aria-label="Category title" className="field" value={c.title} onChange={(e) => onChange({ ...c, title: e.target.value })} />
        {onRemove && <button className="text-xs text-red-400" onClick={onRemove}>Remove category</button>}
      </div>
      {c.resources.map((r, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[10rem_1fr_1fr_auto]">
          <input aria-label="Name" placeholder="Name" className="field" value={r.name} onChange={(e) => onChange({ ...c, resources: c.resources.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
          <input aria-label="URL" placeholder="https://" className="field" value={r.url} onChange={(e) => onChange({ ...c, resources: c.resources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
          <input aria-label="Description" placeholder="Description" className="field" value={r.description} onChange={(e) => onChange({ ...c, resources: c.resources.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })} />
          <button className="text-xs text-red-400" onClick={() => onChange({ ...c, resources: c.resources.filter((_, j) => j !== i) })}>Remove</button>
        </div>))}
      <button className="text-sm text-forge" onClick={() => onChange({ ...c, resources: [...c.resources, { name: "", url: "", description: "" }] })}>+ Add resource</button>
    </div>
  );
  return (
    <Card className="grid gap-5">
      <p className="text-xs text-paper/55">Shown only inside the Lukado card on the About page (opened from the “Official designation” line). Do not add unverified education, certificates, dates or years of experience.</p>
      <div className="grid gap-4 sm:grid-cols-2">{txt("fullName", "Full name")}{txt("professionalName", "Professional name")}{txt("position", "Position / title")}{txt("company", "Company")}</div>
      {txt("intro", "Introduction", 4)}{list("interests", "Interests")}{txt("divisionRole", "Role in the technology division", 3)}{txt("businessAssociation", "Business association (Lukado Team)", 3)}
      {list("responsibilities", "Technical responsibilities")}{txt("coordinationNote", "Coordination vs. personally done work note", 3)}

      <fieldset><legend className="label">Areas of expertise</legend><div className="space-y-3">
        {p.skills.map((g, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[14rem_1fr_auto]">
            <input aria-label="Group title" className="field" value={g.title} onChange={(e) => set("skills", p.skills.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
            <textarea aria-label="Items" rows={3} className="field" value={g.items.join("\n")} onChange={(e) => set("skills", p.skills.map((x, j) => (j === i ? { ...x, items: lines(e.target.value) } : x)))} />
            <button className="text-xs text-red-400" onClick={() => set("skills", p.skills.filter((_, j) => j !== i))}>Remove</button>
          </div>))}
        <button className="text-sm text-forge" onClick={() => set("skills", [...p.skills, { title: "", items: [] }])}>+ Add group</button></div>
      </fieldset>
      {txt("skillsNote", "Expertise note")}

      <fieldset><legend className="label">Learning resources</legend>
        <div className="grid gap-3">{txt("learningHeading", "Heading")}{txt("learningIntro", "Introduction", 3)}{txt("learningDisclaimer", "Disclaimer (keep: resources ≠ certificates)", 2)}</div>
        <div className="mt-3 space-y-3">
          {p.learning.map((c, i) => <div key={i}>{catEditor(c, (n) => set("learning", p.learning.map((x, j) => (j === i ? n : x))), () => set("learning", p.learning.filter((_, j) => j !== i)))}
            <div className="mt-1 flex gap-3 text-xs"><button onClick={() => set("learning", mv(p.learning, i, -1))}>↑ Up</button><button onClick={() => set("learning", mv(p.learning, i, 1))}>↓ Down</button></div></div>)}
          <button className="text-sm text-forge" onClick={() => set("learning", [...p.learning, { code: "", title: "", resources: [] }])}>+ Add category</button>
          <p className="label">Online communities</p>{catEditor(p.community, (n) => set("community", n))}
        </div>
      </fieldset>

      {list("background", "Professional background tags")}{txt("backgroundNote", "Professional background text", 3)}

      <fieldset><legend className="label">Books (each with regional links)</legend><div className="space-y-3">
        {p.books.map((b, i) => (
          <div key={i} className="space-y-2 border border-paper/15 p-3">
            <div className="grid gap-2 sm:grid-cols-2"><input aria-label="Title" className="field" value={b.title} onChange={(e) => set("books", p.books.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /><input aria-label="Author" className="field" value={b.author} onChange={(e) => set("books", p.books.map((x, j) => (j === i ? { ...x, author: e.target.value } : x)))} /></div>
            <textarea aria-label="Description" rows={2} className="field" value={b.description} onChange={(e) => set("books", p.books.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
            {b.links.map((l, k) => (
              <div key={k} className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
                <input aria-label="Region" className="field" value={l.region} onChange={(e) => set("books", p.books.map((x, j) => (j === i ? { ...x, links: x.links.map((y, m) => (m === k ? { ...y, region: e.target.value } : y)) } : x)))} />
                <input aria-label="URL" className="field" value={l.url} onChange={(e) => set("books", p.books.map((x, j) => (j === i ? { ...x, links: x.links.map((y, m) => (m === k ? { ...y, url: e.target.value } : y)) } : x)))} />
                <button className="text-xs text-red-400" onClick={() => set("books", p.books.map((x, j) => (j === i ? { ...x, links: x.links.filter((_, m) => m !== k) } : x)))}>Remove</button>
              </div>))}
            <div className="flex gap-4 text-sm"><button className="text-forge" onClick={() => set("books", p.books.map((x, j) => (j === i ? { ...x, links: [...x.links, { region: "", url: "" }] } : x)))}>+ Add regional link</button><button className="text-red-400" onClick={() => set("books", p.books.filter((_, j) => j !== i))}>Remove book</button></div>
          </div>))}
        <button className="text-sm text-forge" onClick={() => set("books", [...p.books, { title: "", author: p.fullName, description: "", links: [] }])}>+ Add book</button></div>
      </fieldset>

      {(["publications", "projects"] as const).map((k) => (
        <fieldset key={k}><legend className="label">{k === "publications" ? "Additional publications / articles" : "Project contributions"}</legend><div className="space-y-2">
          {p[k].map((x, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              {(["title", "url", "note"] as const).map((f) => <input key={f} aria-label={f} placeholder={f} className="field" value={x[f]} onChange={(e) => set(k, p[k].map((y, j) => (j === i ? { ...y, [f]: e.target.value } : y)))} />)}
              <button className="text-xs text-red-400" onClick={() => set(k, p[k].filter((_, j) => j !== i))}>Remove</button>
            </div>))}
          <button className="text-sm text-forge" onClick={() => set(k, [...p[k], { title: "", url: "", note: "" }])}>+ Add</button></div></fieldset>))}

      <fieldset><legend className="label">Online profiles</legend><div className="space-y-2">
        {p.links.map((l, i) => {
          const up = (patch: Partial<typeof l>) => set("links", p.links.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="grid gap-2 lg:grid-cols-[8rem_1fr_1fr_9rem_auto_auto]">
              <input aria-label="Label" className="field" value={l.label} onChange={(e) => up({ label: e.target.value })} />
              <input aria-label="URL" className="field" value={l.url} onChange={(e) => up({ url: e.target.value })} />
              <input aria-label="Note" className="field" value={l.note} onChange={(e) => up({ note: e.target.value })} />
              <select aria-label="Group" className="field" value={l.group} onChange={(e) => up({ group: e.target.value as typeof l.group })}><option value="professional">Professional</option><option value="social">Social</option><option value="publication">Publication</option><option value="media">Media mention</option></select>
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={l.inSchema} onChange={(e) => up({ inSchema: e.target.checked })} />In schema (sameAs)</label>
              <button className="text-xs text-red-400" onClick={() => set("links", p.links.filter((_, j) => j !== i))}>Remove</button>
            </div>);
        })}
        <button className="text-sm text-forge" onClick={() => set("links", [...p.links, { label: "", url: "", note: "", group: "professional", inSchema: false }])}>+ Add profile</button>
        <p className="text-xs text-paper/50">Tick “In schema” only for accounts that are genuinely his own. Third-party listings and media mentions should stay unticked.</p></div>
      </fieldset>
      {txt("linksNote", "Online profiles note")}

      <fieldset><legend className="label">Photographs (first photo is the main portrait)</legend><div className="space-y-3">
        {p.photos.map((ph, i) => (
          <div key={i} className="grid items-center gap-2 sm:grid-cols-[5rem_1fr_1fr_auto]">
            {/* eslint-disable-next-line @next/next/no-img-element */}<img src={ph.src} alt="" className="h-20 w-16 object-cover" />
            <input aria-label="Alt text" placeholder="Alt text (describe the photo)" className="field" value={ph.alt} onChange={(e) => set("photos", p.photos.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
            <input aria-label="Caption" placeholder="Caption" className="field" value={ph.caption} onChange={(e) => set("photos", p.photos.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))} />
            <div className="flex gap-2 text-xs"><button onClick={() => set("photos", mv(p.photos, i, -1))}>↑</button><button onClick={() => set("photos", mv(p.photos, i, 1))}>↓</button><button className="text-red-400" onClick={() => set("photos", p.photos.filter((_, j) => j !== i))}>Remove</button></div>
          </div>))}
        <FileDrop label="Upload / add a photograph (genuine photos only)" accept=".jpg,.jpeg,.png,.webp" kind="image" folder="team" value={[]} multiple onChange={(v) => set("photos", [...p.photos, ...v.map((m) => ({ src: m.url, alt: "", caption: "" }))])} />
      </div></fieldset>

      <fieldset><legend className="label">Structured data</legend>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.schemaEnabled} onChange={(e) => set("schemaEnabled", e.target.checked)} />Publish Person / Book JSON-LD on the About page</label>
        <div className="mt-2">{list("schemaKnowsAbout", "knowsAbout topics")}</div>
      </fieldset>
      <div><button className="btn-primary !py-2" onClick={() => api("/api/admin/content/profile", "PUT", p).then(() => toast.ok("Saved — live on the About page")).catch(toast.err)}>Save profile</button></div>
    </Card>
  );
}
