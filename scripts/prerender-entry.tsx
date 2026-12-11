// Build-time only (used by scripts/prerender.mjs, never bundled into the app).
// Renders the real public pages (landing / SEO / blog) to static HTML so that
// crawlers without JavaScript see real content and per-page meta tags.
// The app itself still mounts with createRoot() and simply replaces this markup.
import { renderToString } from 'react-dom/server';
import { BlogPage, articleText } from '../src/components/BlogPages';
import { LandingPage } from '../src/components/LandingPage';
import { SeoSubPage, type SeoPageRoute } from '../src/components/SeoPages';
import { BLOG_REDIRECTS, WIKI_ARTICLES, getArticle } from '../src/data/wiki';
import { useEditorStore } from '../src/store/editorStore';

export const SITE_ORIGIN = 'https://struktogrammer.dev';

// Copied verbatim from src/components/SeoPages.tsx (PAGE_META) – keep in sync.
const SEO_META: Record<SeoPageRoute, { title: string; description: string }> = {
  '/din-66261': {
    title: 'DIN 66261 Struktogramm-Symbole & Elemente erklärt | Eren Struktogrammer',
    description:
      'Alle 7 Nassi-Shneiderman-Struktogramm-Elemente nach DIN 66261 einfach erklärt: Sequenz, Unterprogramm, Verzweigung, Fallunterscheidung, Kopf-, Fuß- und Zählschleife.',
  },
  '/operatorenliste-abitur': {
    title: 'Operatorenliste für Struktogramme (BW Informatik Abitur v2.2) | Strukto Online',
    description:
      'Vollständige Operatorenliste für Struktogramme im Informatik-Abitur Baden-Württemberg (v2.2): Deklaration, Initialisierung, Schleifen, Arrays und Unterprogramme.',
  },
  '/hus-struktogrammer-alternative': {
    title: 'HuS Struktogrammer Alternative ohne Java (Browser, Mac, Windows & Linux)',
    description:
      'Moderne HuS Struktogrammer Alternative: Läuft direkt im Browser sowie nativ unter macOS, Windows & Linux ohne Java. Mit Dark Mode, SVG/PNG-Export und Operatorenliste.',
  },
  '/download': {
    title: 'Download: Struktogramm-Editor für Windows, macOS & Linux | Eren Struktogrammer',
    description:
      'Eren Struktogrammer herunterladen: Installer für Windows, macOS und Linux (AppImage, .deb, .rpm) sowie die Prüfungsversion. Kostenlos, ohne Java, komplett offline.',
  },
  '/datenschutz': {
    title: 'Impressum & Datenschutzerklärung | Eren Struktogrammer',
    description: 'Impressum und Datenschutzerklärung für Eren Struktogrammer, die Desktop-Apps und die freiwillige Best-Tools Cloud.',
  },
  '/faq': {
    title: 'Häufige Fragen (FAQ) – Struktogramme online erstellen | Eren Struktogrammer',
    description:
      'Antworten zu Dateiformaten (.stgp, .stgr, .nsd), Datenschutz, Java-freier Nutzung, macOS/Windows-Download und Abitur-Operatoren im Struktogrammer.',
  },
};

export interface PrerenderedPage {
  path: string;
  lang: 'de' | 'en';
  title: string;
  description: string;
  keywords?: string;
  /** hreflang alternates (lang -> absolute URL); empty if the page exists in one language only. */
  alternates: Record<string, string>;
  jsonLd?: object;
  bodyHtml: string;
}

const noop = () => {};

function setLanguage(lang: 'de' | 'en') {
  // During renderToString, zustand's hook reads the *server snapshot*, which is
  // the store's initial state object. Set the language there (and in the current
  // state) directly: build-time only, no persistence side effects, app unaffected.
  const initial = useEditorStore.getInitialState();
  initial.appSettings = { ...initial.appSettings, language: lang };
  useEditorStore.setState((s) => ({ appSettings: { ...s.appSettings, language: lang } }));
}

export function renderPage(path: string): PrerenderedPage | null {
  const lang: 'de' | 'en' = path === '/en' || path.startsWith('/en/') ? 'en' : 'de';
  setLanguage(lang);

  if (path === '/' || path === '/en') {
    const html = renderToString(
      <LandingPage
        onLaunchEditor={noop}
        onNavigate={noop}
        onOpenImprint={noop}
        onOpenStats={noop}
        onReportBug={noop}
      />,
    );
    return {
      path,
      lang,
      title: lang === 'de' ? 'Strukto Online & Struktogrammer – Struktogramme nach DIN 66261 erstellen' : 'Strukto Online – Structogram Editor (DIN 66261) for Browser, macOS, Windows & Linux',
      description: lang === 'de' ? 'Strukto online nutzen: Struktogramme (Nassi-Shneiderman-Diagramme nach DIN 66261) kostenlos im Browser oder als App für Windows & macOS erstellen. Die moderne HuS-Struktogrammer-Alternative ohne Java.' :
        'Create Nassi-Shneiderman structograms (DIN 66261) for free in your browser or as a native app for macOS, Windows & Linux. The modern HuS Struktogrammer alternative without Java.',
      alternates: { de: `${SITE_ORIGIN}/`, en: `${SITE_ORIGIN}/en`, 'x-default': `${SITE_ORIGIN}/` },
      bodyHtml: html,
    };
  }

  if (path in SEO_META) {
    const route = path as SeoPageRoute;
    const html = renderToString(
      <SeoSubPage
        route={route}
        onNavigate={noop}
        onLaunchEditor={noop}
        onOpenImprint={noop}
        onOpenStats={noop}
      />,
    );
    return { path, lang, ...SEO_META[route], alternates: {}, bodyHtml: html };
  }

  const blogMatch = /^(?:\/en)?\/blog(?:\/([^/]+))?$/.exec(path);
  if (blogMatch) {
    const slug = blogMatch[1];
    const article = slug ? getArticle(slug) : undefined;
    if (slug && !article) return null;
    if (article && lang === 'en' && !article.en) return null; // English address of a German-only article: redirect page

    const html = renderToString(
      <BlogPage slug={slug} onNavigate={noop} onLaunchEditor={noop} onOpenImprint={noop} onOpenStats={noop} />,
    );
    const de = lang === 'de';

    if (!article) {
      return {
        path,
        lang,
        title: de
          ? 'Struktogramm-Wiki: Anleitungen, Algorithmen, Prüfung | Eren Struktogrammer'
          : 'Structogram Guides & Algorithms | Eren Struktogrammer',
        description: de
          ? 'Anleitungen zu Struktogrammen nach DIN 66261: alle Elemente, über 20 Algorithmen mit Struktogramm und Python, Abitur, Klassenarbeit, Schreibtischtest und Umstieg.'
          : 'Guides for Nassi-Shneiderman structograms: elements, algorithms with diagram and Python, trace tables and exam-board pseudocode.',
        alternates: { de: `${SITE_ORIGIN}/blog`, en: `${SITE_ORIGIN}/en/blog`, 'x-default': `${SITE_ORIGIN}/blog` },
        bodyHtml: html,
      };
    }

    const text = articleText(article, lang);
    const alternates: Record<string, string> = article.en
      ? {
          de: `${SITE_ORIGIN}/blog/${article.slug}`,
          en: `${SITE_ORIGIN}/en/blog/${article.slug}`,
          'x-default': `${SITE_ORIGIN}/blog/${article.slug}`,
        }
      : {};
    const url = `${SITE_ORIGIN}${path}`;
    return {
      path,
      lang,
      title: text.metaTitle,
      description: text.description,
      keywords: text.keywords.join(', '),
      alternates,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            headline: text.title,
            description: text.description,
            inLanguage: lang,
            datePublished: article.date,
            dateModified: article.date,
            url,
            mainEntityOfPage: url,
            image: `${SITE_ORIGIN}/og-preview.png`,
            keywords: text.keywords.join(', '),
            author: { '@type': 'Person', name: 'Eren Kazokoglu' },
            publisher: { '@type': 'Person', name: 'Eren Kazokoglu' },
          },
          {
            '@type': 'FAQPage',
            mainEntity: text.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE_ORIGIN}${de ? '/blog' : '/en/blog'}` },
              { '@type': 'ListItem', position: 2, name: text.title, item: url },
            ],
          },
        ],
      },
      bodyHtml: html,
    };
  }

  return null;
}

/** Every public page, for the sitemap: path, last change, priority and hreflang alternates. */
export interface SitemapEntry {
  path: string;
  lastmod?: string;
  priority: number;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  alternates?: Record<string, string>;
}

export function sitemapEntries(): SitemapEntry[] {
  const home = { de: `${SITE_ORIGIN}/`, en: `${SITE_ORIGIN}/en` };
  const blog = { de: `${SITE_ORIGIN}/blog`, en: `${SITE_ORIGIN}/en/blog` };
  const newest = WIKI_ARTICLES.map((a) => a.date).sort().at(-1);
  const out: SitemapEntry[] = [
    { path: '/', priority: 1.0, changefreq: 'weekly', alternates: home },
    { path: '/en', priority: 0.9, changefreq: 'weekly', alternates: home },
    { path: '/din-66261', priority: 0.9, changefreq: 'monthly' },
    { path: '/operatorenliste-abitur', priority: 0.9, changefreq: 'monthly' },
    { path: '/hus-struktogrammer-alternative', priority: 0.9, changefreq: 'monthly' },
    { path: '/download', priority: 0.9, changefreq: 'weekly' },
    { path: '/faq', priority: 0.8, changefreq: 'monthly' },
    { path: '/datenschutz', priority: 0.2, changefreq: 'yearly' },
    { path: '/blog', lastmod: newest, priority: 0.9, changefreq: 'weekly', alternates: blog },
    { path: '/en/blog', lastmod: newest, priority: 0.7, changefreq: 'weekly', alternates: blog },
  ];
  for (const a of WIKI_ARTICLES) {
    const alt = a.en ? { de: `${SITE_ORIGIN}/blog/${a.slug}`, en: `${SITE_ORIGIN}/en/blog/${a.slug}` } : undefined;
    out.push({ path: `/blog/${a.slug}`, lastmod: a.date, priority: 0.8, changefreq: 'monthly', alternates: alt });
    if (a.en) out.push({ path: `/en/blog/${a.slug}`, lastmod: a.date, priority: 0.6, changefreq: 'monthly', alternates: alt });
  }
  return out;
}

/** Addresses that only forward: old blog slugs and English addresses of German-only articles. */
export function redirectPages(): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  for (const [old, slug] of Object.entries(BLOG_REDIRECTS)) {
    const a = getArticle(slug)!;
    out.push({ from: `/blog/${old}`, to: `/blog/${slug}` });
    out.push({ from: `/en/blog/${old}`, to: a.en ? `/en/blog/${slug}` : `/blog/${slug}` });
  }
  for (const a of WIKI_ARTICLES) if (!a.en) out.push({ from: `/en/blog/${a.slug}`, to: `/blog/${a.slug}` });
  return out;
}
