import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, BookOpen, Calendar, Clock, Play, Search } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { WikiDiagram, WikiMarkdown, headingId, parseWiki, wikiWordCount } from './wiki/WikiMarkdown';
import {
  WIKI_ARTICLES,
  WIKI_CATEGORIES,
  articleDiagrams,
  blogRedirectTarget,
  categoryLabel,
  getArticle,
  type WikiArticle,
  type WikiCategory,
} from '../data/wiki';
import { useEditorStore } from '../store/editorStore';

const GITHUB_REPO_URL = 'https://github.com/EraldoReal/Eren-Struktogrammer';
const SITE = 'https://struktogrammer.dev';

export interface BlogPageProps {
  slug?: string;
  onNavigate: (path: string) => void;
  onLaunchEditor: () => void;
  onOpenImprint: () => void;
  onOpenStats?: () => void;
}

type Lang = 'de' | 'en';

/** The text of an article in a language; English falls back to German. */
export function articleText(a: WikiArticle, lang: Lang) {
  return lang === 'en' && a.en ? a.en : a.de;
}

export function readMinutes(a: WikiArticle, lang: Lang): number {
  return Math.max(2, Math.round(wikiWordCount(articleText(a, lang).body) / 180));
}

/** `/blog/x` inside an article → `/en/blog/x` on English pages, when that article exists in English. */
function localizeHref(href: string, lang: Lang): string {
  if (lang !== 'en') return href;
  const m = /^\/blog\/([^/#?]+)(.*)$/.exec(href);
  if (m && getArticle(m[1])?.en) return `/en/blog/${m[1]}${m[2]}`;
  if (href === '/blog') return '/en/blog';
  return href;
}

export const BlogPage: React.FC<BlogPageProps> = ({ slug, onNavigate, onLaunchEditor, onOpenImprint, onOpenStats }) => {
  const language = useEditorStore((s) => s.appSettings.language);
  const updateAppSettings = useEditorStore((s) => s.updateAppSettings);
  const lang: Lang = language === 'de' ? 'de' : 'en';
  const isDe = lang === 'de';
  const basePath = isDe ? '/blog' : '/en/blog';

  const [category, setCategory] = useState<'all' | WikiCategory>('all');
  const [query, setQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const article = slug ? getArticle(slug) : undefined;
  const text = article ? articleText(article, lang) : undefined;
  const fallback = !!article && lang === 'en' && !article.en;

  // old addresses and English pages that do not exist → the right article
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const target = blogRedirectTarget(window.location.pathname.replace(/\/+$/, ''));
    if (target) {
      window.history.replaceState(null, '', target);
      onNavigate(target);
    }
  }, [slug, onNavigate]);

  useEffect(() => {
    const title = text
      ? text.metaTitle
      : isDe
        ? 'Struktogramm-Wiki: Anleitungen, Algorithmen, Prüfung | Eren Struktogrammer'
        : 'Structogram Guides & Algorithms | Eren Struktogrammer';
    const description = text
      ? text.description
      : isDe
        ? 'Anleitungen zu Struktogrammen nach DIN 66261: alle Elemente, über 20 Algorithmen mit Struktogramm und Python, Abitur, Klassenarbeit, Schreibtischtest und Umstieg.'
        : 'Guides for Nassi-Shneiderman structograms: elements, algorithms with diagram and Python, trace tables and exam-board pseudocode.';
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    if (text) document.querySelector('meta[name="keywords"]')?.setAttribute('content', text.keywords.join(', '));
    const canonicalPath = article ? (article.en && !isDe ? `/en/blog/${article.slug}` : `/blog/${article.slug}`) : basePath;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `${SITE}${canonicalPath}`);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [article, text, isDe, basePath]);

  const go = (href: string) => onNavigate(localizeHref(href, lang));

  const handleSwitchLanguage = (next: Lang) => {
    updateAppSettings({ language: next });
    if (article) onNavigate(next === 'en' && article.en ? `/en/blog/${article.slug}` : `/blog/${article.slug}`);
    else onNavigate(next === 'de' ? '/blog' : '/en/blog');
  };

  const openExample = (a: WikiArticle) => {
    if (typeof window !== 'undefined') window.location.href = `/app?example=blog:${a.slug}${lang === 'en' && a.en ? ':en' : ''}`;
  };
  const diagrams = article ? articleDiagrams(article, lang) : {};

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WIKI_ARTICLES.filter((a) => (isDe || a.en) && (category === 'all' || a.category === category)).filter((a) => {
      if (!q) return true;
      const t = articleText(a, lang);
      return [t.title, t.excerpt, ...t.keywords].join(' ').toLowerCase().includes(q);
    });
  }, [category, query, lang, isDe]);
  const germanOnly = isDe ? [] : WIKI_ARTICLES.filter((a) => !a.en);
  const categories = WIKI_CATEGORIES.filter((c) => isDe || WIKI_ARTICLES.some((a) => a.en && a.category === c.id));
  const related = article
    ? (() => {
        const own = article.related.map(getArticle).filter((a): a is WikiArticle => !!a && (isDe || !!a.en));
        if (isDe || own.length >= 3) return own.slice(0, 3);
        const more = WIKI_ARTICLES.filter((a) => a.en && a.slug !== article.slug && !own.includes(a))
          .sort((x, y) => Number(y.category === article.category) - Number(x.category === article.category));
        return [...own, ...more].slice(0, 3);
      })()
    : [];

  const toc = useMemo(
    () => (text ? parseWiki(text.body).flatMap((b) => (b.kind === 'h2' ? [{ text: b.text }] : [])) : []),
    [text],
  );

  const link = (href: string, children: React.ReactNode, className: string) => (
    <a
      key={href}
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(href);
      }}
      className={className}
    >
      {children}
    </a>
  );

  return (
    <div ref={scrollRef} className="flex min-h-0 w-full flex-1 select-text flex-col overflow-y-auto bg-white text-neutral-900">
      <SiteHeader active="blog" onNavigate={onNavigate} onLaunchEditor={onLaunchEditor} onSwitchLanguage={handleSwitchLanguage} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {!article || !text ? (
          <div className="space-y-6">
            <section className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                <BookOpen className="h-3.5 w-3.5" />
                {isDe ? `${WIKI_ARTICLES.length} Artikel` : `${WIKI_ARTICLES.filter((a) => a.en).length} articles`}
              </div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
                {isDe ? 'Struktogramme verstehen' : 'Understanding structograms'}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-base">
                {isDe
                  ? 'Alle Elemente nach DIN 66261, Algorithmen mit Struktogramm und Python-Code, Abitur und Klassenarbeit, Schreibtischtest und Umstieg von anderen Editoren. Jedes Beispiel lässt sich mit einem Klick im Editor öffnen.'
                  : 'Elements, algorithms with diagram and Python, trace tables and exam-board pseudocode. Every example opens in the editor with one click.'}
              </p>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="relative block sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isDe ? 'Suchen, z. B. Bubblesort' : 'Search, e.g. binary search'}
                  className="w-full rounded-full border border-neutral-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  data-testid="blog-search"
                />
              </label>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {[{ id: 'all' as const, de: 'Alle', en: 'All' }, ...categories].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      category === c.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-neutral-300 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {c[lang]}
                  </button>
                ))}
              </div>
            </div>

            {list.length === 0 ? (
              <p className="py-10 text-center text-sm text-neutral-500">{isDe ? 'Kein Artikel gefunden.' : 'No article found.'}</p>
            ) : (
              <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {list.map((a) => {
                  const t = articleText(a, lang);
                  const href = lang === 'en' && a.en ? `/en/blog/${a.slug}` : `/blog/${a.slug}`;
                  return link(
                    href,
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="rounded border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-medium text-neutral-700">
                            {categoryLabel(a.category, lang)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-neutral-500">
                            {lang === 'en' && !a.en && <span className="font-semibold text-neutral-400">DE</span>}
                            <Clock className="h-3.5 w-3.5" />
                            {readMinutes(a, lang)} min
                          </span>
                        </div>
                        <h2 className="text-base font-semibold leading-snug text-neutral-900 transition-colors group-hover:text-blue-600">{t.title}</h2>
                        <p className="line-clamp-3 text-sm leading-relaxed text-neutral-600">{t.excerpt}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                        {isDe ? 'Lesen' : 'Read'}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </>,
                    'group flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs transition-all hover:border-neutral-400 hover:shadow-sm',
                  );
                })}
              </section>
            )}

            {germanOnly.length > 0 && !query && category === 'all' && (
              <details className="group rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5" data-testid="blog-german-only">
                <summary className="cursor-pointer list-none text-sm font-semibold text-neutral-800">
                  <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>
                  {`${germanOnly.length} more guides, in German only`}
                </summary>
                <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2" lang="de">
                  {germanOnly.map((a) => (
                    <li key={a.slug}>{link(`/blog/${a.slug}`, a.de.title, 'text-neutral-700 underline decoration-neutral-300 underline-offset-2 hover:text-blue-700')}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
            <article className="min-w-0" data-testid="wiki-article">
              <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500" aria-label="Breadcrumb">
                {link(basePath, <><ArrowLeft className="h-3.5 w-3.5" />{isDe ? 'Alle Artikel' : 'All articles'}</>, 'inline-flex items-center gap-1 hover:text-neutral-900')}
                <span>/</span>
                <span className="font-medium text-neutral-700">{categoryLabel(article.category, lang)}</span>
              </nav>

              <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">{text.title}</h1>
              <p className="mt-3 text-base leading-relaxed text-neutral-600 sm:text-lg">{text.excerpt}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-neutral-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(article.date).toLocaleDateString(isDe ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {readMinutes(article, lang)} {isDe ? 'Min. Lesezeit' : 'min read'}
                </span>
              </div>

              {fallback && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  This article is only available in German.
                </p>
              )}

              {article.example && (
                <button
                  type="button"
                  onClick={() => openExample(article)}
                  className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  data-testid="wiki-open-example"
                >
                  <Play className="h-3.5 w-3.5" />
                  {isDe ? 'Beispiel im Editor öffnen' : 'Open example in the editor'}
                </button>
              )}

              <div className="mt-2">
                <WikiMarkdown body={text.body} diagrams={diagrams} lang={fallback ? 'de' : lang} onNavigate={go} />
              </div>

              {text.faq.length > 0 && (
                <section className="mt-10 rounded-2xl bg-neutral-100/70 p-5 sm:p-6">
                  <h2 id="faq" className="mb-3 text-lg font-semibold">{fallback || isDe ? 'Häufige Fragen' : 'FAQ'}</h2>
                  <div className="divide-y divide-neutral-200">
                    {text.faq.map((f) => (
                      <details key={f.q} className="group py-2.5" open>
                        <summary className="cursor-pointer list-none text-sm font-semibold text-neutral-900">{f.q}</summary>
                        <p className="mt-1 text-sm leading-relaxed text-neutral-700">{f.a}</p>
                      </details>
                    ))}
                  </div>
                </section>
              )}

              <section className="mt-10 space-y-3">
                <h2 className="text-base font-semibold">{isDe ? 'Passend dazu' : 'Related'}</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {related.map((rel) =>
                    link(
                      lang === 'en' && rel.en ? `/en/blog/${rel.slug}` : `/blog/${rel.slug}`,
                      <>
                        <div className="text-[0.6875rem] font-medium text-blue-600">{categoryLabel(rel.category, lang)}</div>
                        <div className="text-sm font-semibold leading-snug text-neutral-900">{articleText(rel, lang).title}</div>
                      </>,
                      'space-y-1 rounded-xl border border-neutral-200 bg-neutral-50/60 p-3.5 transition-all hover:border-blue-400 hover:bg-white',
                    ),
                  )}
                </div>
              </section>
            </article>

            <aside className="hidden lg:block">
              <div className="sticky top-6 space-y-5">
                {toc.length > 0 && (
                  <nav className="space-y-1.5 text-sm">
                    <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{isDe ? 'Inhalt' : 'Contents'}</div>
                    {toc.map((h) => (
                      <a key={h.text} href={`#${headingId(h.text)}`} className="block leading-snug text-neutral-600 hover:text-blue-700">
                        {h.text}
                      </a>
                    ))}
                  </nav>
                )}
                {article.example && diagrams[article.example] && (
                  <div className="rounded-xl border border-neutral-200 p-3">
                    <div className="origin-top scale-100 [&_figure]:my-0 [&_figcaption]:hidden">
                      <WikiDiagram doc={diagrams[article.example]} />
                    </div>
                    <button
                      type="button"
                      onClick={() => openExample(article)}
                      className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Play className="h-3 w-3" />
                      {isDe ? 'Im Editor öffnen' : 'Open in editor'}
                    </button>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="mt-4 shrink-0 border-t border-neutral-300 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-neutral-500 sm:flex-row sm:px-6">
          <span>Eren Struktogrammer · DIN 66261 Editor</span>
          <div className="flex flex-wrap items-center gap-4">
            {link(isDe ? '/' : '/en', isDe ? 'Startseite' : 'Home', 'hover:text-neutral-900 hover:underline underline-offset-4')}
            {link(basePath, 'Blog', 'hover:text-neutral-900 hover:underline underline-offset-4')}
            {link('/din-66261', 'DIN 66261', 'hover:text-neutral-900 hover:underline underline-offset-4')}
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-neutral-900 hover:underline underline-offset-4">
              GitHub
            </a>
            <button type="button" onClick={onOpenImprint} className="cursor-pointer hover:text-neutral-900 hover:underline underline-offset-4">
              {isDe ? 'Impressum & Datenschutz' : 'Imprint & Privacy'}
            </button>
            {onOpenStats && (
              <button type="button" onClick={onOpenStats} className="inline-flex cursor-pointer items-center gap-1 hover:text-neutral-900 hover:underline underline-offset-4">
                <BarChart3 className="h-3.5 w-3.5" />
                Stats
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
