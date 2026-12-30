import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ProjectView, { projectMetadata } from "@/components/ProjectView";
import { getProject } from "@/lib/db";
import { projectHref } from "@/lib/paths";

type Params = { params: Promise<{ division: string; slug: string }> };

// First visit builds the page, then it is served from cache and refreshed every 5 minutes (saves server CPU).
export const revalidate = 300;
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { division, slug } = await params;
  const p = await getProject(division, slug);
  return p ? projectMetadata(p) : {};
}

/** Legacy / uncategorised URL. Categorised projects live at /division/sub-category/project. */
export default async function Page({ params }: Params) {
  const { division, slug } = await params;
  const p = await getProject(division, slug);
  if (!p) notFound();
  if (p.categorySlug) redirect(projectHref(p));
  return <ProjectView p={p} />;
}
