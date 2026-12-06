import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BLOG_POSTS } from './blogPosts';
import { BLOG_POSTS_PART_5 } from './blogPostsPart5';

const sitemap = String(readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8'));

describe('blog posts', () => {
  it('have unique slugs', () => {
    const slugs = BLOG_POSTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('are complete in both languages', () => {
    for (const post of BLOG_POSTS) {
      for (const field of [post.titleDe, post.titleEn, post.metaTitleDe, post.metaTitleEn, post.metaDescriptionDe, post.metaDescriptionEn, post.excerptDe, post.excerptEn]) {
        expect(field.trim().length, post.slug).toBeGreaterThan(10);
      }
      expect(post.sectionsDe.length, post.slug).toBeGreaterThan(0);
      expect(post.sectionsEn.length, post.slug).toBeGreaterThan(0);
      expect(post.keywordsEn.length, post.slug).toBeGreaterThan(0);
    }
  });

  it('keep the meta texts at a length search engines show', () => {
    for (const post of BLOG_POSTS_PART_5) {
      expect(post.metaTitleEn.length, post.slug).toBeLessThanOrEqual(75);
      expect(post.metaTitleDe.length, post.slug).toBeLessThanOrEqual(75);
      expect(post.metaDescriptionEn.length, post.slug).toBeLessThanOrEqual(200);
      expect(post.metaDescriptionDe.length, post.slug).toBeLessThanOrEqual(200);
    }
  });

  it('are all in the sitemap, in German and English', () => {
    for (const post of BLOG_POSTS) {
      expect(sitemap, post.slug).toContain(`<loc>https://struktogrammer.dev/blog/${post.slug}</loc>`);
      expect(sitemap, post.slug).toContain(`<loc>https://struktogrammer.dev/en/blog/${post.slug}</loc>`);
    }
    expect(sitemap).toContain('<loc>https://struktogrammer.dev/download</loc>');
  });

  it('cover the pseudocode dialects of the lists', () => {
    const text = JSON.stringify(BLOG_POSTS_PART_5);
    for (const dialect of ['Cambridge', 'AQA', 'OCR', 'AP CSP', 'IB']) expect(text).toContain(dialect);
  });
});
