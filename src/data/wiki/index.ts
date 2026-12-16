/** The blog / wiki: 40 articles in 5 categories, plus redirects of the old blog addresses. */
import type { WikiArticle, WikiCategory } from './types';
import type { StruktogrammDocument } from '../../model/types';
import { GRUNDLAGEN } from './articles/grundlagen';
import { ALGORITHMEN } from './articles/algorithmen';
import { PRUEFUNG } from './articles/pruefung';
import { UMSTIEG } from './articles/umstieg';
import { PROGRAMMIEREN } from './articles/programmieren';
import { ENGLISH_DIAGRAMS } from './articles/english';

export type { WikiArticle, WikiCategory, WikiText, WikiFaq } from './types';

export const WIKI_ARTICLES: WikiArticle[] = [...GRUNDLAGEN, ...ALGORITHMEN, ...PRUEFUNG, ...UMSTIEG, ...PROGRAMMIEREN].map((a) =>
  ENGLISH_DIAGRAMS[a.slug] ? { ...a, diagramsEn: ENGLISH_DIAGRAMS[a.slug] } : a,
);

/** The diagrams an article shows in a language (English pages use the English versions where they exist). */
export function articleDiagrams(a: WikiArticle, lang: 'de' | 'en'): Record<string, StruktogrammDocument> {
  return lang === 'en' && a.en && a.diagramsEn ? { ...a.diagrams, ...a.diagramsEn } : a.diagrams;
}

export const WIKI_CATEGORIES: { id: WikiCategory; de: string; en: string }[] = [
  { id: 'grundlagen', de: 'Grundlagen', en: 'Basics' },
  { id: 'algorithmen', de: 'Algorithmen', en: 'Algorithms' },
  { id: 'pruefung', de: 'Prüfung & Unterricht', en: 'Exams & teaching' },
  { id: 'umstieg', de: 'Umstieg & Vergleich', en: 'Switching & comparison' },
  { id: 'programmieren', de: 'Programmieren & Export', en: 'Programming & export' },
];

export function categoryLabel(id: WikiCategory, lang: 'de' | 'en'): string {
  const c = WIKI_CATEGORIES.find((x) => x.id === id);
  return c ? c[lang] : id;
}

export function getArticle(slug: string): WikiArticle | undefined {
  return WIKI_ARTICLES.find((a) => a.slug === slug);
}

/** Old blog addresses (before 4.0) → new article. Pages are generated as redirects. */
export const BLOG_REDIRECTS: Record<string, string> = {
  'besser-als-nassi-online-editoren': 'vergleich-eren-struktogrammer-vs-hus',
  'informatik-abitur-struktogramme-tipps': 'informatik-abi-baden-wuerttemberg-operatoren',
  'unterprogramme-und-arrays-im-struktogramm': 'unterprogramme-und-funktionen-mit-parametern',
  'fibonacci-folge-iterativ-rekursiv-struktogramm': 'rekursion-im-struktogramm-erklaert',
  'geldautomat-pin-pruefung-struktogramm': 'taschenrechner-menue-struktogramm',
  'struktogramm-in-c-cpp-csharp-uebersetzen': 'struktogramm-in-csharp-uebersetzen',
  'struktogramm-in-javascript-typescript-umwandeln': 'struktogramm-in-java-uebersetzen',
  'struktogramm-in-php-uebersetzen': 'struktogramm-in-java-uebersetzen',
  'struktogramm-ipad-chromebook-ohne-installation': 'struktogramm-auf-dem-ipad-und-tablet',
  'struktogramm-vs-uml-aktivitaetsdiagramm': 'struktogramm-vs-pseudocode-vergleich',
  'struktogramm-datenbank-schleifen-sql-erm': 'struktogramm-schleifen-erklaert',
  'zeitkomplexitaet-big-o-im-struktogramm-erkennen': 'verschachtelte-schleifen-verstehen-struktogramm',
  'struktogramm-barrierefrei-drucken-dark-mode': 'struktogramm-exportieren-svg-png-pdf-word',
  'struktogrammer-v2-neuheiten-ueberblick': 'struktogramm-erstellen-anleitung',
  'vs-code-autovervollstaendigung-struktogramm': 'anweisung-deklaration-ein-ausgabe-struktogramm',
  'smart-lowercase-variablennamen-formatieren': 'variablen-tracking-und-gueltigkeitsbereich',
  'struktogramm-check-unbekannte-variablen-erkennen': 'struktogramm-typische-fehler-vermeiden',
  'tabellenkopf-und-parameter-direkt-bearbeiten': 'unterprogramme-und-funktionen-mit-parametern',
  'deklaration-initialisierung-und-aufruf-ketten': 'anweisung-deklaration-ein-ausgabe-struktogramm',
  'rekursion-im-struktogramm-beispiel': 'rekursion-im-struktogramm-erklaert',
  'arrays-und-listen-im-struktogramm-durchlaufen': 'durchschnitt-summe-minmax-array-struktogramm',
  'eigene-operatoren-und-schulstandards-anpassen': 'eigene-operatoren-mit-platzhaltern-pseudocode',
  'cambridge-igcse-pseudocode-structogram': 'pseudocode-styles-ocr-edexcel-ap-csp-ib',
  'aqa-gcse-pseudocode-structogram': 'pseudocode-styles-ocr-edexcel-ap-csp-ib',
  'nassi-shneiderman-diagram-generator-online-free': 'was-ist-ein-struktogramm-din-66261',
  'nassi-shneiderman-diagram-vs-flowchart-exams': 'struktogramm-vs-programmablaufplan-pap',
  'struktogramm-editor-linux-appimage-deb-rpm': 'struktogramm-auf-dem-ipad-und-tablet',
  'structogram-to-python-pseudocode-converter': 'struktogramm-in-python-java-umwandeln',
  'struktogrammer-3-3-neuheiten-ueberblick': 'struktogramm-erstellen-anleitung',
};

/** Where an old or missing address should go: `/blog/x` or `/en/blog/x` → new path, or null. */
export function blogRedirectTarget(path: string): string | null {
  const m = /^(\/en)?\/blog\/([^/]+)$/.exec(path);
  if (!m) return null;
  const [, en, slug] = m;
  const target = getArticle(BLOG_REDIRECTS[slug] ?? slug);
  if (!target) return null;
  if (target.slug === slug && (!en || target.en)) return null; // the page exists
  return en && target.en ? `/en/blog/${target.slug}` : `/blog/${target.slug}`;
}
