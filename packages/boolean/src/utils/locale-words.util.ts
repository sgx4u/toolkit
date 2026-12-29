import { localeWordsByLanguage } from "../data/locale-words.data.js";
import type { LocaleWordsType } from "../data/locale-words.data.js";

/**
 * Finds the yes and no words of a locale by its language: `fr-CA` reads `fr`,
 * in any letter case.
 *
 * @example
 * readLocaleWords("fr-CA")?.truthy // ["oui"]
 * readLocaleWords("xx") // undefined
 */
export function readLocaleWords(
    locale: string | null | undefined,
): LocaleWordsType | undefined {
    if (locale === undefined || locale === null) return undefined;

    return localeWordsByLanguage[locale.split("-")[0]!.toLowerCase()];
}
