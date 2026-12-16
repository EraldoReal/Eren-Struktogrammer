import { describe, expect, it } from 'vitest';
import { convertDiagramToPythonDetailed } from '../../engine/pythonExport';
import { convertDiagramToCSharpDetailed } from '../../engine/csharpExport';
import { convertDiagramToJavaDetailed } from '../../engine/javaExport';
import { parseWiki, wikiWordCount } from '../../components/wiki/WikiMarkdown';
import { BLOG_REDIRECTS, WIKI_ARTICLES, articleDiagrams, blogRedirectTarget, getArticle } from './index';
import type { DiagramNode } from '../../model/types';

const nodeTexts = (nodes: DiagramNode[]): string[] => [JSON.stringify(nodes)];
const GERMAN = /Deklaration|Initialisierung|Zuweisung|Einlesen|Ausgabe|Rückgabe|Aufruf|Zähle|Wiederhole|Schrittweite|Ganzzahl|Dezimalzahl|Zeichenkette|Anzahl der|[äöüß]/;

const texts = WIKI_ARTICLES.flatMap((a) => [
  { a, lang: 'de' as const, t: a.de },
  ...(a.en ? [{ a, lang: 'en' as const, t: a.en }] : []),
]);

describe('wiki articles', () => {
  it('have unique slugs', () => {
    const slugs = WIKI_ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(texts.map((x) => [`${x.a.slug} (${x.lang})`, x] as const))('%s is complete', (_, { a, lang, t }) => {
    const words = wikiWordCount(t.body);
    expect(words, 'word count').toBeGreaterThanOrEqual(lang === 'de' ? 300 : 130);
    expect(t.metaTitle.length, 'meta title').toBeLessThanOrEqual(65);
    expect(t.description.length, 'description').toBeGreaterThanOrEqual(80);
    expect(t.description.length, 'description').toBeLessThanOrEqual(170);
    expect(t.faq.length, 'faq').toBeGreaterThanOrEqual(lang === 'de' ? 3 : 2);
    expect(t.keywords.length).toBeGreaterThan(0);
    const blocks = parseWiki(t.body);
    expect(blocks.filter((b) => b.kind === 'h2').length, 'headings').toBeGreaterThanOrEqual(3);
    // at least one picture: a structogram or a screenshot
    expect(blocks.some((b) => b.kind === 'diagram' || b.kind === 'shot'), 'image').toBe(true);
    for (const b of blocks) {
      if (b.kind === 'diagram' || b.kind === 'python' || b.kind === 'java' || b.kind === 'csharp') expect(a.diagrams[b.key], b.key).toBeDefined();
    }
    // internal links point to existing articles
    for (const [, href] of t.body.matchAll(/\]\((\/[^)]+)\)/g)) {
      const blog = /^\/(?:en\/)?blog\/([^/#]+)/.exec(href);
      if (blog) expect(getArticle(blog[1]), href).toBeDefined();
    }
  });

  it('have structograms that convert to Python without gaps', () => {
    for (const a of WIKI_ARTICLES) {
      for (const [key, doc] of Object.entries(a.diagrams)) {
        const { warnings } = convertDiagramToPythonDetailed(doc);
        expect(warnings.map((w) => w.text), `${a.slug}/${key}`).toEqual([]);
      }
      if (a.example) expect(a.diagrams[a.example], a.slug).toBeDefined();
      for (const r of a.related) expect(getArticle(r), `${a.slug} → ${r}`).toBeDefined();
    }
  });

  it('have structograms that convert to Java that compiles without gaps (articles that embed Java)', () => {
    for (const a of WIKI_ARTICLES) {
      const embedsJava = [a.de, a.en].some((t) => t && /\[\[java:/.test(t.body));
      if (!embedsJava) continue;
      for (const [key, doc] of Object.entries(a.diagrams)) {
        const { warnings } = convertDiagramToJavaDetailed(doc);
        expect(warnings.map((w) => w.text), `${a.slug}/${key}`).toEqual([]);
      }
    }
  });

  it('have structograms that convert to C# without gaps (articles that embed C#)', () => {
    let seen = 0;
    for (const a of WIKI_ARTICLES) {
      if (![a.de, a.en].some((t) => t && /\[\[csharp:/.test(t.body))) continue;
      seen++;
      for (const [key, doc] of Object.entries(a.diagrams)) {
        expect(convertDiagramToCSharpDetailed(doc).warnings.map((w) => w.text), `${a.slug}/${key}`).toEqual([]);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('show English structograms on English pages, and they convert to Python', () => {
    for (const a of WIKI_ARTICLES.filter((x) => x.en)) {
      const used = [...a.en!.body.matchAll(/\[\[(?:diagram|python|java|csharp):([^\]]+)\]\]/g)].map((m) => m[1]);
      const docs = articleDiagrams(a, 'en');
      for (const key of [...used, ...(a.example ? [a.example] : [])]) {
        const doc = docs[key];
        expect(doc, `${a.slug}/${key}`).toBeDefined();
        const words = [doc.name, doc.parameterList ?? '', ...nodeTexts(doc.nodes)].filter((t) => GERMAN.test(t));
        expect(words, `${a.slug}/${key} is still German`).toEqual([]);
        const { warnings } = convertDiagramToPythonDetailed(doc, { lang: 'en' });
        expect(warnings.map((w) => w.text), `${a.slug}/${key}`).toEqual([]);
      }
      for (const key of Object.keys(a.diagramsEn ?? {})) expect(a.diagrams[key], `${a.slug}/${key} has no German original`).toBeDefined();
    }
  });

  it('redirect every old address to an existing article', () => {
    for (const [from, to] of Object.entries(BLOG_REDIRECTS)) {
      expect(getArticle(from), from).toBeUndefined();
      expect(getArticle(to), to).toBeDefined();
      expect(blogRedirectTarget(`/blog/${from}`)).toBe(`/blog/${to}`);
    }
  });
});
