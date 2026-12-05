import type { ArtKind } from "./services";
export interface Art { slug: string; service: string; art: ArtKind; related: string[]; title: string; seoTitle: string; seoDescription: string; primary: string; secondary: string[]; tags: string[]; excerpt: string; body: string }
