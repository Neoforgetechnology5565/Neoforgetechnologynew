import type { Post } from "../types";
import { fitDescription } from "../seo-title";
import { ADDENDA } from "./addenda";
import { ARTICLES_A } from "./articles-a";
import { ARTICLES_B } from "./articles-b";
import { ARTICLES_C } from "./articles-c";
import type { Art } from "./types";
export { RICH_MAP, RICH_SERVICES } from "./services";

/** The sixteen CAD/BIM articles. Dates are fixed so the blog order is stable. */
const ALL: Art[] = [...ARTICLES_A, ...ARTICLES_B, ...ARTICLES_C];
const START = Date.UTC(2026, 10, 14, 9);
const serviceHref = (s: string) => `/services/${s}`;
export const CADMCP_ARTICLES = ALL;
export const CADMCP_MAP: Record<string, Art> = Object.fromEntries(ALL.map((a) => [a.slug, a]));

export function cadmcpPosts(): Post[] {
  return ALL.map((a, i) => {
    let body = a.body; const add = ADDENDA[a.slug];
    if (add) body = body.replace("\n## Frequently asked questions", `\n${add}\n\n## Frequently asked questions`);
    const rel = a.related.map((s) => CADMCP_MAP[s]).filter(Boolean).map((r) => `- [${r.title}](/blog/${r.slug})`).join("\n");
    body += `\n\n## Related reading\n\n${rel}\n\n*Service page: [${a.service.replace(/-/g, " ")}](${serviceHref(a.service)}). This article is general information. It describes what custom development can support and does not claim existing products, clients or results. Check Autodesk's and Trimble's current documentation for supported versions and capabilities before you plan a project.*`;
    const t = START + i * 86_400_000;
    return { id: `cadmcp-${a.slug}`, title: a.title, slug: a.slug, excerpt: a.excerpt, content: body, cover: null, coverAlt: `Conceptual illustration: ${a.title}`, videoLinks: [], tags: a.tags, division: "cad-bim" as const, author: "Neo Forge Team", seoTitle: a.seoTitle, seoDescription: fitDescription(a.seoDescription, 160), status: "published" as const, publishedAt: t, createdAt: t, updatedAt: t, service: a.service, art: a.art };
  });
}
