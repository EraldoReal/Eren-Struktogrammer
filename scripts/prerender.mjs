// Prerender public pages (SEO) after `vite build`.
//
// For every URL in public/sitemap.xml (including "/") this writes
// dist/<route>/index.html containing:
//   - the real React markup of that page (so crawlers without JS see content)
//   - its own <title>, description, canonical, hreflang, Open Graph + JSON-LD
//
// The untouched build output is kept as dist/app.html for the editor (/app).
// In the browser, main.tsx mounts with createRoot(), which replaces the markup.
//
// Usage: npm run build:web   (= npm run build && node scripts/prerender.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ORIGIN = 'https://struktogrammer.dev';
const SKIP = new Set(['/app']);

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function replaceOnce(html, regex, replacement, label) {
  const found = typeof regex === 'string' ? html.includes(regex) : regex.test(html);
  if (!found) throw new Error(`prerender: template is missing ${label}`);
  // Function replacement so "$" in rendered content is never treated as a pattern.
  return html.replace(regex, () => replacement);
}

function buildHtml(template, page) {
  const url = `${ORIGIN}${page.path}`;
  let html = template;

  html = replaceOnce(html, /<html lang="[^"]*">/, `<html lang="${page.lang}">`, '<html lang>');
  html = replaceOnce(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(page.title)}</title>`, '<title>');
  html = replaceOnce(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${esc(page.description)}" />`,
    'meta description',
  );
  if (page.keywords) {
    html = replaceOnce(
      html,
      /<meta\s+name="keywords"\s+content="[^"]*"\s*\/>/,
      `<meta name="keywords" content="${esc(page.keywords)}" />`,
      'meta keywords',
    );
  }
  html = replaceOnce(
    html,
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${url}" />`,
    'canonical',
  );

  // hreflang: replace the template's (homepage) alternates with page-specific ones.
  html = html.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>/g, '');
  const alternates = Object.entries(page.alternates)
    .map(([lang, href]) => `\n    <link rel="alternate" hreflang="${lang}" href="${href}" />`)
    .join('');
  html = html.replace(/(<link rel="canonical" href="[^"]*" \/>)/, `$1${alternates}`);

  // Open Graph / Twitter
  const ogLocale = page.lang === 'en' ? 'en_US' : 'de_DE';
  const ogAlt = page.lang === 'en' ? 'de_DE' : 'en_US';
  html = html
    .replace(/<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${page.jsonLd ? 'article' : 'website'}" />`)
    .replace(/<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${ogLocale}" />`)
    .replace(/<meta property="og:locale:alternate" content="[^"]*" \/>/, `<meta property="og:locale:alternate" content="${ogAlt}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(page.title)}" />`)
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${esc(page.description)}" />`,
    )
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(page.title)}" />`)
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${esc(page.description)}" />`,
    );

  if (page.jsonLd) {
    const json = JSON.stringify(page.jsonLd).replace(/</g, '\\u003c');
    html = html.replace('</head>', `    <script type="application/ld+json">${json}</script>\n  </head>`);
  }

  // Real page content instead of the generic homepage <noscript> teaser.
  html = html.replace(/\s*<noscript>[\s\S]*?<\/noscript>/, '');
  html = replaceOnce(html, '<div id="root"></div>', `<div id="root">${page.bodyHtml}</div>`, '#root');

  return html;
}

function sitemapPaths() {
  const xml = fs.readFileSync(path.join(ROOT, 'public', 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].trim().replace(ORIGIN, '') || '/')
    .filter((p) => !SKIP.has(p));
}

async function main() {
  const templatePath = path.join(DIST, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error('prerender: dist/index.html not found – run `npm run build` first.');
  }
  const template = fs.readFileSync(templatePath, 'utf8');

  // Vite in SSR mode compiles the TSX entry with the project's normal config.
  const vite = await createServer({
    root: ROOT,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });

  let written = 0;
  let redirects = 0;
  const missing = [];
  try {
    const { renderPage, redirectPages } = await vite.ssrLoadModule('/scripts/prerender-entry.tsx');
    // Old blog addresses: a tiny page that forwards (meta refresh + canonical), so links and rankings survive.
    for (const { from, to } of redirectPages()) {
      const outDir = path.join(DIST, ...from.split('/').filter(Boolean));
      fs.mkdirSync(outDir, { recursive: true });
      const url = `${ORIGIN}${to}`;
      fs.writeFileSync(
        path.join(outDir, 'index.html'),
        `<!doctype html><html><head><meta charset="utf-8"><title>Weiterleitung</title>` +
          `<link rel="canonical" href="${url}"><meta name="robots" content="noindex">` +
          `<meta http-equiv="refresh" content="0; url=${to}"></head>` +
          `<body><a href="${to}">${url}</a><script>location.replace(${JSON.stringify(to)})</script></body></html>`,
      );
      redirects += 1;
    }
    for (const route of sitemapPaths()) {
      const page = renderPage(route);
      if (!page) {
        missing.push(route);
        continue;
      }
      const outDir = path.join(DIST, ...route.split('/').filter(Boolean));
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), buildHtml(template, page));
      written += 1;
    }
  } finally {
    await vite.close();
  }

  // The editor keeps the untouched entry page; nginx serves it for /app.
  // (The desktop app is built with `npm run build`, which never runs this script.)
  fs.writeFileSync(path.join(DIST, 'app.html'), template);
  if (missing.length) {
    throw new Error(`prerender: no page for sitemap routes: ${missing.join(', ')}`);
  }
  console.log(`prerender: wrote ${written} static pages and ${redirects} redirect pages to dist/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
