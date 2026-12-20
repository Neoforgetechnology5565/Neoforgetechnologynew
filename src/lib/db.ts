import "server-only";
import { PROFILE_DEFAULTS, type ProfileContent } from "./profile";
import { unstable_cache, revalidatePath, revalidateTag } from "next/cache";
import { adminDb, isFirebaseConfigured } from "./firebase-admin";
import { ABOUT_DEFAULTS, BRANDING_DEFAULTS, CONTACT_DEFAULTS, HOME_DEFAULTS, LEGAL_DEFAULTS } from "./defaults";
import type { AboutContent, Branding, Category, Post, ContactSettings, Faq, HomeContent, LegalContent, Project, Review } from "./types";
import { DEFAULT_CATEGORIES, DIVISIONS, isHiddenDivision, type DivisionSlug } from "./divisions";
import { slugify } from "./utils";
import { BLOG_ARTICLES } from "./blog-articles";
import { cadmcpPosts } from "./cadmcp";
import { SAMPLE_TESTIMONIALS } from "./sample-testimonials";

const toReview = (id: string, d: FirebaseFirestore.DocumentData): Review => ({
  id, name: d.name ?? "", role: d.role ?? "", quote: d.quote ?? "", rating: Number(d.rating) || 0,
  source: d.source ?? "", sourceUrl: d.sourceUrl ?? "", order: d.order ?? 0, enabled: d.enabled !== false,
  kind: d.kind === "sample" ? "sample" : "verified", permission: d.permission === true, evidence: d.evidence ?? "",
});

export const C = {
  categories: "categories",
  projects: "projects",
  faqs: "faqs",
  reviews: "reviews",
  posts: "posts",
  content: "content",
  inquiries: "inquiries",
  subscribers: "subscribers",
  chats: "chats",
  presence: "presence",
  meta: "meta",
  daily: "analytics_daily",
  visitors: "analytics_visitors",
  totals: "analytics_totals",
} as const;

const TAG = "data";
export function invalidate() {
  revalidateTag(TAG);
  revalidatePath("/", "layout");
}

/** Public reads must never take the site down: fall back to defaults when Firestore is unavailable. */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!isFirebaseConfigured()) return fallback;
  try {
    return await fn();
  } catch (e) {
    console.error("[db] read failed", e);
    return fallback;
  }
}

const cached = <T>(key: string, fn: () => Promise<T>) => unstable_cache(fn, [key], { tags: [TAG], revalidate: 300 });

/* ---------- normalisers (also the source of truth for "backfill" migrations) ---------- */
export function toProject(id: string, d: FirebaseFirestore.DocumentData): Project {
  return {
    id,
    title: d.title ?? "",
    slug: d.slug ?? id,
    division: d.division ?? "computer-vision",
    categoryId: d.categoryId ?? "",
    categoryName: d.categoryName ?? "",
    categorySlug: d.categorySlug ?? "",
    summary: d.summary ?? "",
    description: d.description ?? "",
    cover: d.cover ?? null,
    gallery: d.gallery ?? [],
    documents: d.documents ?? [],
    files: d.files ?? [],
    videoUrl: d.videoUrl ?? "",
    videoLinks: d.videoLinks ?? (d.videoUrl ? [d.videoUrl] : []),
    video: d.video ?? null,
    technologies: d.technologies ?? [],
    features: d.features ?? [],
    kind: (["client", "demo", "prototype"].includes(d.kind) ? d.kind : "") as Project["kind"],
    industry: d.industry ?? "",
    objective: d.objective ?? "",
    challenge: d.challenge ?? "",
    solution: d.solution ?? "",
    results: d.results ?? "",
    pipeline: d.pipeline ?? [],
    featured: d.featured ?? false,
    status: d.status === "published" ? "published" : "draft",
    order: d.order ?? 0,
    createdAt: d.createdAt ?? 0,
    updatedAt: d.updatedAt ?? 0,
  };
}
export function toCategory(id: string, d: FirebaseFirestore.DocumentData): Category {
  return {
    id,
    name: d.name ?? "",
    slug: d.slug ?? id,
    division: d.division ?? "computer-vision",
    description: d.description ?? "",
    capabilities: d.capabilities ?? [],
    enabled: d.enabled !== false,
    order: d.order ?? 0,
  };
}
export function toPost(id: string, d: FirebaseFirestore.DocumentData): Post {
  return {
    id, title: d.title ?? "", slug: d.slug ?? id, excerpt: d.excerpt ?? "", content: d.content ?? "",
    cover: d.cover ?? null, coverAlt: d.coverAlt ?? "", videoLinks: d.videoLinks ?? [], tags: d.tags ?? [],
    division: d.division ?? "", author: d.author ?? "Neo Forge Team", seoTitle: d.seoTitle ?? "", seoDescription: d.seoDescription ?? "",
    status: d.status === "published" ? "published" : "draft", publishedAt: d.publishedAt ?? 0, createdAt: d.createdAt ?? 0, updatedAt: d.updatedAt ?? 0,
  };
}
const toFaq = (id: string, d: FirebaseFirestore.DocumentData): Faq => ({
  id,
  question: d.question ?? "",
  answer: d.answer ?? "",
  order: d.order ?? 0,
  enabled: d.enabled !== false,
});

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
const byProject = (a: Project, b: Project) => a.order - b.order || b.createdAt - a.createdAt;

/* ---------- admin (uncached) reads ---------- */
export async function adminListProjects(): Promise<Project[]> {
  const snap = await adminDb().collection(C.projects).get();
  return snap.docs.map((d) => toProject(d.id, d.data())).sort(byProject);
}
export async function adminListCategories(): Promise<Category[]> {
  const snap = await adminDb().collection(C.categories).get();
  return snap.docs.map((d) => toCategory(d.id, d.data())).sort(byOrder);
}
export async function adminListFaqs(): Promise<Faq[]> {
  const snap = await adminDb().collection(C.faqs).get();
  return snap.docs.map((d) => toFaq(d.id, d.data())).sort(byOrder);
}

export async function adminListPosts(): Promise<Post[]> {
  const snap = await adminDb().collection(C.posts).get();
  return snap.docs.map((d) => toPost(d.id, d.data())).sort((a, b) => (b.publishedAt || b.createdAt) - (a.publishedAt || a.createdAt));
}

/* ---------- public cached reads ---------- */
/** Sub-categories of a public division that has none saved yet come from the built-in defaults, so new divisions show their services before the database is updated. */
function withDefaults(list: Category[]): Category[] {
  const out = [...list];
  for (const d of DIVISIONS) {
    if (out.some((c) => c.division === d.slug)) continue;
    (DEFAULT_CATEGORIES[d.slug] ?? []).forEach(([name, description], i) => out.push({ id: `default-${d.slug}-${slugify(name)}`, name, slug: slugify(name), division: d.slug, description, capabilities: [], enabled: true, order: i }));
  }
  return out;
}
export const getCategories = cached("categories", async () =>
  withDefaults(await safe(async () => (await adminListCategories()).filter((c) => c.enabled && !isHiddenDivision(c.division)), [] as Category[])),
);

export const getPublishedProjects = cached("published-projects", () =>
  safe(async () => (await adminListProjects()).filter((p) => p.status === "published" && !isHiddenDivision(p.division)), [] as Project[]),
);

export const getPublishedPosts = cached("published-posts", async () => {
  const saved = await safe(async () => (await adminListPosts()).filter((p) => p.status === "published"), [] as Post[]);
  const slugs = new Set(saved.map((p) => p.slug));  // an article saved in the admin with the same slug replaces the built-in one
  return [...saved, ...[...BLOG_ARTICLES, ...cadmcpPosts()].filter((b) => !slugs.has(b.slug))].sort((a, b) => (b.publishedAt || b.createdAt) - (a.publishedAt || a.createdAt));
});
export async function getPost(slug: string): Promise<Post | null> {
  return (await getPublishedPosts()).find((p) => p.slug === slug) ?? null;
}
export async function getRelatedPosts(p: Post, n = 3): Promise<Post[]> {
  const score = (x: Post) => x.tags.filter((t) => p.tags.includes(t)).length * 2 + Number(!!p.division && x.division === p.division);
  return (await getPublishedPosts()).filter((x) => x.id !== p.id).sort((a, b) => score(b) - score(a) || b.publishedAt - a.publishedAt).slice(0, n);
}

export async function getProject(division: string, slug: string): Promise<Project | null> {
  const all = await getPublishedProjects();
  return all.find((p) => p.division === division && p.slug === slug) ?? null;
}

export async function getRelated(p: Project, n = 3): Promise<Project[]> {
  const all = await getPublishedProjects();
  const same = all.filter((x) => x.id !== p.id && x.division === p.division);
  same.sort((a, b) => Number(b.categoryId === p.categoryId) - Number(a.categoryId === p.categoryId));
  return same.slice(0, n);
}

export async function getFeaturedProjects(ids: string[], n = 6): Promise<Project[]> {
  const all = await getPublishedProjects();
  const picked = ids.map((id) => all.find((p) => p.id === id)).filter((p): p is Project => !!p);
  if (picked.length) return picked.slice(0, n);
  return all.filter((p) => p.featured).slice(0, n);
}

export async function adminListReviews(): Promise<Review[]> {
  const snap = await adminDb().collection(C.reviews).get();
  return snap.docs.map((d) => toReview(d.id, d.data())).sort(byOrder);
}
/** Genuine reviews only: samples never reach the verified section, the star markup or any rating. */
export const getReviews = cached("reviews", () =>
  safe(async () => (await adminListReviews()).filter((r) => r.enabled && r.kind === "verified"), [] as Review[]),
);

const SAMPLES_MARKER = "sampleTestimonials";
export async function samplesSeeded(): Promise<boolean> {
  return (await adminDb().collection(C.content).doc(SAMPLES_MARKER).get()).exists;
}
/** Illustrative testimonials: the built-in 20 until an admin imports them, then whatever is enabled in Admin → Reviews. */
export const getSampleTestimonials = cached("sample-testimonials", () =>
  safe(async () => {
    if (!(await samplesSeeded())) return SAMPLE_TESTIMONIALS;
    return (await adminListReviews()).filter((r) => r.enabled && r.kind === "sample").map((r) => ({ id: r.id, name: r.name, role: r.role, quote: r.quote, order: r.order }));
  }, SAMPLE_TESTIMONIALS),
);
export async function seedSampleTestimonials(): Promise<number> {
  const db = adminDb();
  if (await samplesSeeded()) return 0;
  const batch = db.batch();
  for (const t of SAMPLE_TESTIMONIALS) batch.set(db.collection(C.reviews).doc(t.id), { name: t.name, role: t.role, quote: t.quote, rating: 0, source: "", sourceUrl: "", order: t.order, enabled: true, kind: "sample", permission: false, evidence: "" });
  batch.set(db.collection(C.content).doc(SAMPLES_MARKER), { seeded: true, at: Date.now() });
  await batch.commit();
  invalidate();
  return SAMPLE_TESTIMONIALS.length;
}

export const getFaqs = cached("faqs", () =>
  safe(async () => (await adminListFaqs()).filter((f) => f.enabled), [] as Faq[]),
);

async function readContent<T extends object>(key: string, defaults: T): Promise<T> {
  return safe(async () => {
    const doc = await adminDb().collection(C.content).doc(key).get();
    return { ...defaults, ...(doc.data() as Partial<T> | undefined) };
  }, defaults);
}
export const getHome = cached("content-home", () => readContent<HomeContent>("home", HOME_DEFAULTS));
export const getAbout = cached("content-about", () => readContent<AboutContent>("about", ABOUT_DEFAULTS));
export const getBranding = cached("content-branding", () => readContent<Branding>("branding", BRANDING_DEFAULTS));
export const getContactSettings = cached("content-contact", () => readContent<ContactSettings>("contact", CONTACT_DEFAULTS));

export const getLegal = cached("content-legal", () => readContent<LegalContent>("legal", LEGAL_DEFAULTS));

export const getProfile = cached("content-profile", () => readContent<ProfileContent>("profile", PROFILE_DEFAULTS));

export async function adminGetContent(key: "home" | "about" | "contact" | "branding" | "legal" | "profile") {
  const defaults = { home: HOME_DEFAULTS, about: ABOUT_DEFAULTS, contact: CONTACT_DEFAULTS, branding: BRANDING_DEFAULTS, legal: LEGAL_DEFAULTS, profile: PROFILE_DEFAULTS }[key];
  return readContent(key, defaults as object);
}

export type { DivisionSlug };
