// Generates public/sitemap.xml from the routes and the wiki articles (scripts/prerender-entry.tsx).
// Every article is listed in German, the English address only where an English version exists;
// redirect-only addresses (old blog slugs) are never listed. Runs as part of `npm run build:web`.
//
// Usage: node scripts/sitemap.mjs          (writes public/sitemap.xml)
//        node scripts/sitemap.mjs --check  (fails if the file is out of date)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'sitemap.xml');
const ORIGIN = 'https://struktogrammer.dev';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function render(entries) {
  const urls = entries.map((e) => {
    const lines = [`    <loc>${esc(ORIGIN + e.path)}</loc>`];
    for (const [lang, href] of Object.entries(e.alternates ?? {})) {
      lines.push(`    <xhtml:link rel="alternate" hreflang="${lang}" href="${esc(href)}" />`);
    }
    if (e.alternates?.de) lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(e.alternates.de)}" />`);
    if (e.lastmod) lines.push(`    <lastmod>${e.lastmod}</lastmod>`);
    lines.push(`    <changefreq>${e.changefreq}</changefreq>`, `    <priority>${e.priority.toFixed(1)}</priority>`);
    return `  <url>\n${lines.join('\n')}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

function check(entries, redirects) {
  const paths = entries.map((e) => e.path);
  const dupes = paths.filter((p, i) => paths.indexOf(p) !== i);
  if (dupes.length) throw new Error(`sitemap: duplicate paths ${dupes.join(', ')}`);
  const redirected = new Set(redirects.map((r) => r.from));
  const bad = paths.filter((p) => redirected.has(p) || p === '/app');
  if (bad.length) throw new Error(`sitemap: lists redirect or app addresses ${bad.join(', ')}`);
  for (const e of entries) {
    if (!/^\/[\w\-/]*$/.test(e.path)) throw new Error(`sitemap: odd path ${e.path}`);
    if (e.lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(e.lastmod)) throw new Error(`sitemap: bad lastmod ${e.lastmod}`);
    for (const href of Object.values(e.alternates ?? {})) {
      if (!paths.includes(href.replace(ORIGIN, '') || '/')) throw new Error(`sitemap: alternate ${href} of ${e.path} is not listed`);
    }
  }
}

async function main() {
  const vite = await createServer({ root: ROOT, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { sitemapEntries, redirectPages } = await vite.ssrLoadModule('/scripts/prerender-entry.tsx');
    const entries = sitemapEntries();
    check(entries, redirectPages());
    const xml = render(entries);
    if (process.argv.includes('--check')) {
      if (fs.readFileSync(OUT, 'utf8') !== xml) throw new Error('sitemap: public/sitemap.xml is out of date, run node scripts/sitemap.mjs');
      console.log(`sitemap: up to date (${entries.length} URLs)`);
    } else {
      fs.writeFileSync(OUT, xml);
      console.log(`sitemap: wrote ${entries.length} URLs to public/sitemap.xml`);
    }
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
