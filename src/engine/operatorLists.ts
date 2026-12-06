/** Which own operators belong to which language, and how lists are switched on and off. */
import { OPERATOR_LISTS, DEFAULT_LIST_ID, type OperatorListDef } from '../data/operatorLists.ts';
import type { AppSettings, CustomOperatorEntry } from '../model/types.ts';
import { MAX_CUSTOM_OPERATORS, findSameTemplate } from './customOperators.ts';

type OperatorSettings = Pick<AppSettings, 'language' | 'customOperators' | 'operatorsByLanguage'>;

const NONE: CustomOperatorEntry[] = [];

/**
 * The operators of the language that is set now. German keeps its place in `customOperators` (so nothing
 * changes there); every other language has its own list.
 */
export function operatorsOf(settings: OperatorSettings): CustomOperatorEntry[] {
  return settings.language === 'en' ? (settings.operatorsByLanguage?.en ?? NONE) : (settings.customOperators ?? NONE);
}

/** The settings change that stores `list` as the operators of the language that is set now. */
export function operatorsPatch(settings: OperatorSettings, list: CustomOperatorEntry[]): Partial<AppSettings> {
  return settings.language === 'en'
    ? { operatorsByLanguage: { ...settings.operatorsByLanguage, en: list } }
    : { customOperators: list };
}

export function findList(id: string): OperatorListDef | undefined {
  return OPERATOR_LISTS.find((l) => l.id === id);
}

export function listsFor(language: 'de' | 'en'): readonly OperatorListDef[] {
  return OPERATOR_LISTS.filter((l) => l.language === language);
}

/** The entries of a list; the ids stay the same, so switching a list on twice never doubles it. */
export function listEntries(list: OperatorListDef): CustomOperatorEntry[] {
  return list.operators.map((o, i) => ({ ...o, id: `${list.id}:${i}`, listId: list.id }));
}

/** Adds a list; operators whose template exists already are skipped (the first one would win anyway). */
export function addList(current: readonly CustomOperatorEntry[], list: OperatorListDef): CustomOperatorEntry[] {
  const result = [...current];
  for (const entry of listEntries(list)) {
    if (result.length >= MAX_CUSTOM_OPERATORS) break;
    if (findSameTemplate(entry.syntax, result)) continue;
    result.push(entry);
  }
  return result;
}

export function removeList(current: readonly CustomOperatorEntry[], listId: string): CustomOperatorEntry[] {
  return current.filter((o) => o.listId !== listId);
}

export function activeListIds(current: readonly CustomOperatorEntry[]): string[] {
  return [...new Set(current.map((o) => o.listId).filter((id): id is string => Boolean(id)))];
}

/**
 * Development builds of v3.3 kept the English starter set in `customOperators` and marked it with
 * `starterSetOffered`. Nobody else has that flag; the entries move to the English list.
 */
export function migrateOperatorSettings(settings: AppSettings): AppSettings {
  if (!settings.starterSetOffered) return settings;
  const { starterSetOffered: _flag, ...rest } = settings;
  const moved = settings.customOperators ?? [];
  return {
    ...rest,
    customOperators: [],
    operatorsByLanguage: { ...settings.operatorsByLanguage, en: settings.operatorsByLanguage?.en ?? moved },
  };
}

/** English starts with the default list – once: as long as it has no list of its own. */
export function offerDefaultList(settings: AppSettings, isExamEdition: boolean): AppSettings {
  if (settings.language !== 'en' || isExamEdition || settings.operatorsByLanguage?.en !== undefined) return settings;
  const list = findList(DEFAULT_LIST_ID);
  return list ? { ...settings, operatorsByLanguage: { ...settings.operatorsByLanguage, en: addList([], list) } } : settings;
}
