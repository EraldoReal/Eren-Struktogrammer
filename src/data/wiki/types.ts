import type { StruktogrammDocument } from '../../model/types';

export type WikiCategory = 'grundlagen' | 'algorithmen' | 'pruefung' | 'umstieg' | 'programmieren';

export interface WikiFaq {
  q: string;
  a: string;
}

/** One language version of an article. */
export interface WikiText {
  title: string;
  /** <title>, at most ~65 characters */
  metaTitle: string;
  /** meta description, at most ~160 characters */
  description: string;
  /** teaser on the overview page */
  excerpt: string;
  /**
   * Markdown subset (see `src/components/wiki/WikiMarkdown.tsx`):
   * `## heading`, paragraphs, `- lists`, `1. lists`, `| tables |`, ```code```, `> tip`,
   * `**bold**`, `` `code` ``, `[link](/blog/slug)` and block embeds on their own line:
   * `[[diagram:key]]`, `[[python:key]]`, `[[shot:file.webp|alt text]]`.
   */
  body: string;
  faq: WikiFaq[];
  keywords: string[];
}

export interface WikiArticle {
  slug: string;
  category: WikiCategory;
  /** ISO date of the last real change */
  date: string;
  de: WikiText;
  /** only for articles that are worth reading in English */
  en?: WikiText;
  /** structograms used by the embeds, keyed by name */
  diagrams: Record<string, StruktogrammDocument>;
  /** English versions of some diagrams (same keys), used on English pages */
  diagramsEn?: Record<string, StruktogrammDocument>;
  /** diagram opened by "Im Editor öffnen" */
  example?: string;
  /** slugs of related articles */
  related: string[];
}
