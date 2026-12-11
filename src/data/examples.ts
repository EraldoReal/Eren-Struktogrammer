/** Built-in example diagrams: landing page, screenshots, blog and `/app?example=<id>`. */
import type { StruktogrammDocument } from '../model/types';
import { articleDiagrams, getArticle } from './wiki';

export const DEMO_DIAGRAM_DE: StruktogrammDocument = {
  id: 'demo-struktogramm-de',
  name: 'notenschnittBerechnen',
  parameterList: 'noten: Array',
  x: 0,
  y: 0,
  width: 560,
  zIndex: 1,
  nodes: [
    {
      id: 'd1',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: summe = 0',
    },
    {
      id: 'd2',
      type: 'sequence',
      text: 'Deklaration und Initialisierung: anzahl = Anzahl der Elemente des Arrays noten',
    },
    {
      id: 'd3',
      type: 'for',
      text: 'Zähle i von 0 bis anzahl - 1, Schrittweite 1',
      body: [
        {
          id: 'd4',
          type: 'sequence',
          text: 'Zuweisung: summe = summe + noten[i]',
        },
      ],
    },
    {
      id: 'd5',
      type: 'if',
      text: 'anzahl > 0',
      trueLabel: 'wahr',
      falseLabel: 'falsch',
      thenBranch: [
        {
          id: 'd6',
          type: 'sequence',
          text: 'Rückgabe: summe / anzahl',
        },
      ],
      elseBranch: [
        {
          id: 'd7',
          type: 'sequence',
          text: 'Rückgabe: 0',
        },
      ],
    },
  ],
};

export const DEMO_DIAGRAM_EN: StruktogrammDocument = {
  id: 'demo-struktogramm-en',
  name: 'calculateAverage',
  parameterList: 'grades: Array',
  x: 0,
  y: 0,
  width: 560,
  zIndex: 1,
  nodes: [
    {
      id: 'e1',
      type: 'sequence',
      text: 'sum ← 0',
    },
    {
      id: 'e2',
      type: 'sequence',
      text: 'count ← length(grades)',
    },
    {
      id: 'e3',
      type: 'for',
      text: 'for i ← 0 to count - 1',
      body: [
        {
          id: 'e4',
          type: 'sequence',
          text: 'sum ← sum + grades[i]',
        },
      ],
    },
    {
      id: 'e5',
      type: 'if',
      text: 'count > 0',
      trueLabel: 'true',
      falseLabel: 'false',
      thenBranch: [
        {
          id: 'e6',
          type: 'sequence',
          text: 'return sum / count',
        },
      ],
      elseBranch: [
        {
          id: 'e7',
          type: 'sequence',
          text: 'return 0',
        },
      ],
    },
  ],
};


export const BUBBLESORT_DE: StruktogrammDocument = {
  id: 'example-bubblesort',
  name: 'bubblesort',
  parameterList: 'zahlen: Array',
  x: 0,
  y: 0,
  width: 600,
  zIndex: 1,
  nodes: [
    { id: 'b1', type: 'sequence', text: 'Deklaration und Initialisierung: n = Anzahl der Elemente des Arrays zahlen' },
    {
      id: 'b2',
      type: 'for',
      text: 'Zähle i von 0 bis n - 2, Schrittweite 1',
      body: [
        {
          id: 'b3',
          type: 'for',
          text: 'Zähle j von 0 bis n - 2 - i, Schrittweite 1',
          body: [
            {
              id: 'b4',
              type: 'if',
              text: 'zahlen[j] > zahlen[j + 1]',
              trueLabel: 'wahr',
              falseLabel: 'falsch',
              thenBranch: [
                { id: 'b5', type: 'sequence', text: 'Deklaration und Initialisierung: tmp = zahlen[j]' },
                { id: 'b6', type: 'sequence', text: 'Zuweisung: zahlen[j] = zahlen[j + 1]' },
                { id: 'b7', type: 'sequence', text: 'Zuweisung: zahlen[j + 1] = tmp' },
              ],
              elseBranch: [],
            },
          ],
        },
      ],
    },
    { id: 'b8', type: 'sequence', text: 'Rückgabe: zahlen' },
  ],
};

const EXAMPLES: Record<string, StruktogrammDocument> = {
  notenschnitt: DEMO_DIAGRAM_DE,
  average: DEMO_DIAGRAM_EN,
  bubblesort: BUBBLESORT_DE,
};

/** `notenschnitt`, `bubblesort`, … or `blog:<slug>` for the example of a blog post. */
export function findExample(id: string): StruktogrammDocument | undefined {
  if (id.startsWith('blog:')) {
    const [slug, lang] = id.slice(5).split(':');
    const a = getArticle(slug);
    return a?.example ? articleDiagrams(a, lang === 'en' ? 'en' : 'de')[a.example] : undefined;
  }
  return EXAMPLES[id];
}
