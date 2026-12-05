// Explains, at the element, why a spot could not be translated to Python.
import type { StruktogrammDocument } from '../model/types.ts';
import type { PythonExportWarning } from './pythonExport.ts';
import { collectDiagramHints } from './structogramCheck.ts';

const ADVICE: Record<PythonExportWarning['kind'], { de: string; en: string }> = {
  statement: {
    de: 'Schreibe die Anweisung zum Beispiel so: „Zuweisung: x = 5“, „Ausgabe: x“ oder „Einlesen: x“.',
    en: 'Write the statement like “x = 5”, “output x” or “input x”.',
  },
  condition: {
    de: 'Schreibe die Bedingung als Vergleich, zum Beispiel „x > 5 und y = 0“.',
    en: 'Write the condition as a comparison, for example “x > 5 and y = 0”.',
  },
  loop: {
    de: 'Schreibe den Schleifenkopf zum Beispiel so: „Zähle i von 1 bis 10“.',
    en: 'Write the loop header like “for i from 1 to 10”.',
  },
  switch: {
    de: 'Als Fälle eignen sich Werte, Bereiche („1..5“) oder Vergleiche („> 10“).',
    en: 'Cases can be values, ranges (“1..5”) or comparisons (“> 10”).',
  },
  flow: {
    de: '„Abbruch“ und „Weiter“ funktionieren nur innerhalb einer Schleife.',
    en: '“break” and “continue” only work inside a loop.',
  },
};

export function explainTodo(
  warning: PythonExportWarning,
  diagram: StruktogrammDocument,
  diagrams: readonly StruktogrammDocument[],
  lang: 'de' | 'en',
  /** False when the structogram checks are switched off. */
  withHints = true,
): string {
  const quoted = warning.text.replace(/\s+/g, ' ').trim();
  const head =
    lang === 'de' ? `Nicht in Python übersetzt: „${quoted}“.` : `Not translated to Python: “${quoted}”.`;
  // a concrete hint on the element says more than general advice (hints exist in German only)
  const specific = withHints && lang === 'de' && warning.nodeId && collectDiagramHints(diagram, diagrams).has(warning.nodeId);
  return specific ? head : `${head} ${ADVICE[warning.kind][lang]}`;
}
