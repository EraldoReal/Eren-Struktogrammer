// Build-time only (used by scripts/prerender.mjs, never bundled into the app).
// Renders the real public pages (landing / SEO / blog) to static HTML so that
// crawlers without JavaScript see real content and per-page meta tags.
// The app itself still mounts with createRoot() and simply replaces this markup.
import { renderToString } from 'react-dom/server';
import { BlogPage } from '../src/components/BlogPages';
import { LandingPage } from '../src/components/LandingPage';
import { SeoSubPage, type SeoPageRoute } from '../src/components/SeoPages';
import { BLOG_POSTS, getBlogPostBySlug } from '../src/data/blogPosts';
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
    const post = slug ? getBlogPostBySlug(slug) : undefined;
    if (slug && !post) return null;

    const html = renderToString(
      <BlogPage
        slug={slug}
        onNavigate={noop}
        onLaunchEditor={noop}
        onOpenImprint={noop}
        onOpenStats={noop}
      />,
    );
    const de = lang === 'de';
    const suffix = slug ? `/${slug}` : '';
    const alternates = {
      de: `${SITE_ORIGIN}/blog${suffix}`,
      en: `${SITE_ORIGIN}/en/blog${suffix}`,
      'x-default': `${SITE_ORIGIN}/blog${suffix}`,
    };

    if (!post) {
      return {
        path,
        lang,
        title: de
          ? 'Struktogramm-Blog & Ratgeber (DIN 66261) | Eren Struktogrammer'
          : 'Structogram Blog & Guides (DIN 66261) | Eren Struktogrammer',
        description: de
          ? 'Anleitungen, Beispiele, Vergleiche (HuS & Nassi-Editoren) sowie Abitur-Tipps rund um Struktogramme nach DIN 66261.'
          : 'Step-by-step guides, comparisons, and exam tips for DIN 66261 Nassi-Shneiderman structograms.',
        alternates,
        bodyHtml: html,
      };
    }

    const title = de ? post.metaTitleDe : post.metaTitleEn;
    const description = de ? post.metaDescriptionDe : post.metaDescriptionEn;
    return {
      path,
      lang,
      title,
      description,
      keywords: (de ? post.keywordsDe : post.keywordsEn).join(', '),
      alternates,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: de ? post.titleDe : post.titleEn,
        description,
        inLanguage: lang,
        datePublished: post.date,
        dateModified: post.date,
        url: `${SITE_ORIGIN}${path}`,
        mainEntityOfPage: `${SITE_ORIGIN}${path}`,
        image: `${SITE_ORIGIN}/og-preview.png`,
        keywords: (de ? post.keywordsDe : post.keywordsEn).join(', '),
        author: { '@type': 'Person', name: 'Eren Kazokoglu' },
        publisher: { '@type': 'Person', name: 'Eren Kazokoglu' },
      },
      bodyHtml: html,
    };
  }

  return null;
}

export const ALL_BLOG_SLUGS = BLOG_POSTS.map((p) => p.slug);
