import type { DivisionSlug } from "./divisions";

export interface MediaRef {
  url: string;
  publicId: string;
  resourceType: "image" | "video" | "raw";
  format?: string;
  bytes?: number;
  name?: string;
  width?: number;
  height?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  division: DivisionSlug;
  description: string;
  capabilities: string[];
  enabled: boolean;
  order: number;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  division: DivisionSlug;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  summary: string;
  description: string;
  cover: MediaRef | null;
  gallery: MediaRef[];
  documents: MediaRef[];
  files: MediaRef[];
  videoUrl: string;
  /** YouTube / Vimeo links shown as clickable thumbnails */
  videoLinks: string[];
  video: MediaRef | null;
  technologies: string[];
  features: string[];
  /** What the work is: a completed client project, an internal demonstration, or a conceptual prototype. Empty = not labelled yet (nothing is claimed). */
  kind?: "" | "client" | "demo" | "prototype";
  industry?: string;
  objective?: string;
  challenge: string;
  solution: string;
  results: string;
  pipeline: string[];
  featured: boolean;
  status: "draft" | "published";
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  /** Markdown-style body (rendered without raw HTML) */
  content: string;
  cover: MediaRef | null;
  coverAlt: string;
  videoLinks: string[];
  tags: string[];
  /** Optional division this article relates to — used for internal links */
  division: DivisionSlug | "";
  author: string;
  seoTitle: string;
  seoDescription: string;
  status: "draft" | "published";
  /** Optional service page slug this article belongs to (built-in articles) */
  service?: string;
  /** Conceptual illustration shown instead of a photo cover (built-in CAD/BIM articles) */
  art?: "mcp" | "bim" | "cad" | "civil" | "sketchup" | "audit";
  publishedAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  order: number;
  enabled: boolean;
}

export interface Review {
  id: string;
  name: string;
  /** Job title and/or company */
  role: string;
  quote: string;
  /** 1–5, or 0 when the review has no star rating */
  rating: number;
  /** Where the review is published, e.g. Clutch or LinkedIn (optional) */
  source: string;
  sourceUrl: string;
  order: number;
  enabled: boolean;
  /** "sample" = illustrative testimonial (own disclosure, no platform or stars); "verified" = a genuine client review with permission and evidence. */
  kind: "sample" | "verified";
  /** Verified only: the client agreed to publication. */
  permission: boolean;
  /** Verified only: where the proof is kept; admin record, never shown publicly. */
  evidence: string;
}

export interface HomeContent {
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  primaryCta: string;
  secondaryCta: string;
  featuredProjectIds: string[];
  capabilities: { title: string; body: string }[];
}

export interface LegalContent {
  privacy: string;
  terms: string;
  /** Shown as "Last updated" (free text, e.g. 12 October 2026) */
  updated: string;
}

export interface AboutContent {
  headline: string;
  description: string;
  approach: string;
  capabilities: string[];
}

export interface ContactSettings {
  email: string;
  /** Optional second email shown on the website for people who want to write to a specific person. It is NEVER used for notifications: those go to NOTIFY_TO or the main email above. */
  extraEmail?: string;
  /** Optional label shown next to the second email, for example "Sales, Joseph" */
  extraEmailLabel?: string;
  phone: string;
  whatsapp: string;
  location: string;
  linkedin: string;
  github: string;
  x: string;
  youtube: string;
  /** Other official profile pages (Google Business Profile, Fiverr, Upwork, Clutch, GoodFirms, Crunchbase, Facebook, Instagram …). Used only in the site's structured data (schema.org sameAs). */
  otherProfiles?: string[];
  chatEnabled: boolean;
  chatGreeting: string;
  /** Answer live-chat messages automatically with an AI assistant (needs ANTHROPIC_API_KEY) */
  aiChatReply: boolean;
  /** Email an automatic acknowledgement to people who send the contact form (needs SMTP) */
  aiEmailReply: boolean;
}

export interface Branding {
  /** Logo for LIGHT backgrounds (dark lettering) — used in the header */
  logoLight: MediaRef | null;
  /** Logo for DARK backgrounds (white lettering) — used in the footer */
  logoDark: MediaRef | null;
  /** Square icon — favicon, app icon, browser tab */
  icon: MediaRef | null;
  /** Crop uniform empty margins around the logos automatically (Cloudinary e_trim) */
  autoTrim: boolean;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  company: string;
  projectType: string;
  division: string;
  budget: string;
  timeline: string;
  message: string;
  files: MediaRef[];
  /** International inquiry fields (older inquiries do not have them) */
  service?: string; country?: string; phone?: string; phoneE164?: string; currency?: string; preferredContact?: string; intent?: "project" | "quote" | "sample"; tz?: string;
  status: "unread" | "read";
  createdAt: number;
  /** Approximate, IP-derived context of the visit that led to this inquiry (only when the visitor accepted statistics). */
  visitor?: { country: string; regionName: string; city: string; source: string; channel: string; landing: string; pages: number; visits: number; device: string; firstSeen: number; daysToContact: number; approximate: true };
  /** Set when an automatic acknowledgement email was sent to the visitor */
  autoReply?: { at: number; ai: boolean };
  /** Replies you sent from the admin (also emailed to the visitor) */
  replies?: { at: number; text: string }[];
}
