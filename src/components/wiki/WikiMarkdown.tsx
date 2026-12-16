/**
 * Renders the small Markdown subset of the wiki articles (see `WikiText.body`), including
 * embedded structograms (rendered as SVG from the real diagram data), Python code made by the
 * converter and screenshots. Works with renderToString (prerendering).
 */
import React from 'react';
import { Lightbulb } from 'lucide-react';
import type { StruktogrammDocument } from '../../model/types';
import { renderDiagramToSvgString } from '../../engine/svgExport';
import { convertDiagramToPython } from '../../engine/pythonExport';
import { convertDiagramToCSharp } from '../../engine/csharpExport';
import { convertDiagramToJava } from '../../engine/javaExport';
import { createDefaultStyle } from '../../model/defaults';

export type WikiBlock =
  | { kind: 'h2' | 'h3'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'tip'; text: string }
  | { kind: 'diagram' | 'python' | 'java' | 'csharp'; key: string }
  | { kind: 'shot'; file: string; alt: string };

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

/** Parses the article body into blocks (exported for tests). */
export function parseWiki(body: string): WikiBlock[] {
  const lines = body.replace(/\r/g, '').split('\n');
  const blocks: WikiBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) {
      i++;
      continue;
    }
    if (t.startsWith('```')) {
      const lang = t.slice(3).trim();
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push({ kind: 'code', lang, code: code.join('\n') });
      continue;
    }
    const embed = /^\[\[(diagram|python|java|csharp|shot):([^|\]]+)(?:\|([^\]]*))?\]\]$/.exec(t);
    if (embed) {
      const [, kind, key, alt] = embed;
      blocks.push(kind === 'shot' ? { kind: 'shot', file: key, alt: alt ?? '' } : { kind: kind as 'diagram' | 'python' | 'java' | 'csharp', key });
      i++;
      continue;
    }
    if (t.startsWith('### ')) {
      blocks.push({ kind: 'h3', text: t.slice(4) });
      i++;
      continue;
    }
    if (t.startsWith('## ')) {
      blocks.push({ kind: 'h2', text: t.slice(3) });
      i++;
      continue;
    }
    if (t.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const row = splitRow(lines[i]);
        if (!row.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(row);
        i++;
      }
      blocks.push({ kind: 'table', head: rows[0] ?? [], rows: rows.slice(1) });
      continue;
    }
    if (/^[-*] /.test(t) || /^\d+\. /.test(t)) {
      const ordered = /^\d+\. /.test(t);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\d+\. /.test(lines[i].trim()) : /^[-*] /.test(lines[i].trim()))) {
        items.push(lines[i].trim().replace(/^([-*]|\d+\.) /, ''));
        i++;
      }
      blocks.push({ kind: ordered ? 'ol' : 'ul', items });
      continue;
    }
    if (t.startsWith('> ')) {
      const text: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) text.push(lines[i++].trim().slice(2));
      blocks.push({ kind: 'tip', text: text.join(' ') });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,3} |```|\||[-*] |\d+\. |> |\[\[)/.test(lines[i].trim())) {
      para.push(lines[i++].trim());
    }
    blocks.push({ kind: 'p', text: para.join(' ') });
  }
  return blocks;
}

/** Plain words of the body (for reading time and tests). */
export function wikiWordCount(body: string): number {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[\[[^\]]*\]\]/g, ' ')
    .split(/\s+/)
    .filter((w) => /\p{L}/u.test(w)).length;
}

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** **bold**, `code`, [text](href) */
function inline(text: string, onNavigate: (href: string) => void): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={k++} className="font-semibold text-neutral-900">{m[1]}</strong>);
    else if (m[2]) out.push(<code key={k++} className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[0.9em] text-neutral-800">{m[2]}</code>);
    else {
      const href = m[4];
      const internal = href.startsWith('/');
      out.push(
        <a
          key={k++}
          href={href}
          {...(internal
            ? { onClick: (e: React.MouseEvent) => { e.preventDefault(); onNavigate(href); } }
            : { target: '_blank', rel: 'noreferrer' })}
          className="font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:decoration-blue-700"
        >
          {m[3]}
        </a>,
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const svgCache = new Map<string, string>();
function diagramSvg(doc: StruktogrammDocument): string {
  let svg = svgCache.get(doc.id);
  if (!svg) {
    svg = renderDiagramToSvgString(doc, createDefaultStyle(), { transparent: false, padding: 12 });
    svgCache.set(doc.id, svg);
  }
  return svg;
}

const defaultCaption = (doc: StruktogrammDocument, lang: 'de' | 'en') => {
  const name = `${doc.name}${doc.parameterList ? `(${doc.parameterList})` : ''}`;
  return lang === 'de' ? `Struktogramm „${name}“ nach DIN 66261` : `Structogram “${name}” (DIN 66261)`;
};

export const WikiDiagram: React.FC<{ doc: StruktogrammDocument; caption?: string; lang?: 'de' | 'en' }> = ({ doc, caption, lang = 'de' }) => (
  <figure className="my-5">
    <div
      role="img"
      aria-label={caption ?? defaultCaption(doc, lang)}
      className="overflow-x-auto rounded-xl border border-neutral-200 bg-white p-3 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: diagramSvg(doc) }}
    />
    <figcaption className="mt-1.5 text-center text-xs text-neutral-500">
      {caption ?? defaultCaption(doc, lang)}
    </figcaption>
  </figure>
);

export interface WikiMarkdownProps {
  body: string;
  diagrams: Record<string, StruktogrammDocument>;
  lang: 'de' | 'en';
  onNavigate: (href: string) => void;
}

export const WikiMarkdown: React.FC<WikiMarkdownProps> = ({ body, diagrams, lang, onNavigate }) => {
  const blocks = parseWiki(body);
  const de = lang === 'de';
  return (
    <div className="text-[0.95rem] leading-relaxed text-neutral-700 sm:text-base">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'h2':
            return (
              <h2 key={i} id={headingId(b.text)} className="mt-9 mb-3 scroll-mt-20 text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl">
                {b.text}
              </h2>
            );
          case 'h3':
            return <h3 key={i} className="mt-6 mb-2 text-base font-semibold text-neutral-900 sm:text-lg">{b.text}</h3>;
          case 'p':
            return <p key={i} className="my-3">{inline(b.text, onNavigate)}</p>;
          case 'ul':
            return (
              <ul key={i} className="my-3 list-disc space-y-1.5 pl-5 marker:text-blue-500">
                {b.items.map((item, k) => <li key={k}>{inline(item, onNavigate)}</li>)}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className="my-3 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-blue-600">
                {b.items.map((item, k) => <li key={k}>{inline(item, onNavigate)}</li>)}
              </ol>
            );
          case 'table':
            return (
              <div key={i} className="my-5 overflow-x-auto rounded-xl border border-neutral-200">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-neutral-50">
                    <tr>
                      {b.head.map((h, k) => (
                        <th key={k} className="border-b border-neutral-200 px-3 py-2 font-semibold text-neutral-900">{inline(h, onNavigate)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {b.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, k) => (
                          <td key={k} className="px-3 py-2 align-top">{inline(cell, onNavigate)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'code':
            return (
              <pre key={i} className="my-4 overflow-x-auto rounded-xl bg-neutral-950 p-4 font-mono text-[0.8rem] leading-relaxed text-neutral-100">
                <code>{b.code}</code>
              </pre>
            );
          case 'tip':
            return (
              <div key={i} className="my-5 flex gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-neutral-800">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <div>{inline(b.text, onNavigate)}</div>
              </div>
            );
          case 'diagram': {
            const doc = diagrams[b.key];
            return doc ? <WikiDiagram key={i} doc={doc} lang={lang} /> : null;
          }
          case 'python': {
            const doc = diagrams[b.key];
            if (!doc) return null;
            return (
              <figure key={i} className="my-5">
                <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-4 font-mono text-[0.8rem] leading-relaxed text-neutral-100">
                  <code>{convertDiagramToPython(doc, { lang })}</code>
                </pre>
                <figcaption className="mt-1.5 text-center text-xs text-neutral-500">
                  {de ? 'Python-Code, automatisch aus dem Struktogramm erzeugt' : 'Python code, generated from the structogram'}
                </figcaption>
              </figure>
            );
          }
          case 'java': {
            const doc = diagrams[b.key];
            if (!doc) return null;
            return (
              <figure key={i} className="my-5">
                <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-4 font-mono text-[0.8rem] leading-relaxed text-neutral-100">
                  <code>{convertDiagramToJava(doc, { lang })}</code>
                </pre>
                <figcaption className="mt-1.5 text-center text-xs text-neutral-500">
                  {de ? 'Java-Code (Main.java), automatisch aus dem Struktogramm erzeugt' : 'Java code (Main.java), generated from the structogram'}
                </figcaption>
              </figure>
            );
          }
          case 'csharp': {
            const doc = diagrams[b.key];
            if (!doc) return null;
            return (
              <figure key={i} className="my-5">
                <pre className="overflow-x-auto rounded-xl bg-neutral-950 p-4 font-mono text-[0.8rem] leading-relaxed text-neutral-100">
                  <code>{convertDiagramToCSharp(doc, { lang }).replace(/\n{3,}/g, '\n\n').trim()}</code>
                </pre>
                <figcaption className="mt-1.5 text-center text-xs text-neutral-500">
                  {de ? 'C#-Code (Program.cs), automatisch aus dem Struktogramm erzeugt' : 'C# code (Program.cs), generated from the structogram'}
                </figcaption>
              </figure>
            );
          }
          case 'shot':
            return (
              <figure key={i} className="my-6">
                <img
                  src={`/screenshots/${b.file}`}
                  alt={b.alt}
                  loading="lazy"
                  decoding="async"
                  width={1440}
                  height={860}
                  className="h-auto w-full rounded-xl border border-neutral-200 shadow-sm"
                />
                {b.alt && <figcaption className="mt-1.5 text-center text-xs text-neutral-500">{b.alt}</figcaption>}
              </figure>
            );
        }
      })}
    </div>
  );
};
