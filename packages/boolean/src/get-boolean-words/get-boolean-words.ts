import {
    englishFalsyWords,
    englishTruthyWords,
} from "../constants/english-words.constants.js";
import { readLocaleWords } from "../utils/locale-words.util.js";
import type { BooleanWordsType } from "./get-boolean-words.type.js";

/**
 * Lists the words `parseBoolean` reads as `true` and as `false`.
 *
 * The English words come first, in their stored order, then the words of the
 * locale's language. A word is never listed twice, so `no` appears once for
 * `es`. Only the language part of the locale counts, so `hi-IN` reads `hi`, in
 * any letter case. With no locale, `null`, or a language the package does not
 * know, the result is the English words alone. Every call returns new arrays, so
 * a caller may change them.
 *
 * @decision It takes a locale and no option to ask for one side, because a caller reads `truthy` or `falsy` from the result.
 * @example
 * getBooleanWords().truthy // ["true", "t", "yes", "y", "on", "1", "enable", "enabled"]
 * getBooleanWords("fr").falsy // ["false", "f", "no", "n", "off", "0", "disable", "disabled", "non"]
 * @see {@link parseBoolean} Reads a value as `true` or `false` using these words.
 * @see {@link listBooleanLocales} Lists the languages whose words are added.
 */
export function getBooleanWords(locale?: string | null): BooleanWordsType {
    const localeWords = readLocaleWords(locale);

    return {
        truthy: mergeWords(englishTruthyWords, localeWords?.truthy),
        falsy: mergeWords(englishFalsyWords, localeWords?.falsy),
    };
}

/** Joins the English words and the locale words into a new list without repeats. */
function mergeWords(
    englishWords: readonly string[],
    localeWords: readonly string[] = [],
): string[] {
    return [...new Set([...englishWords, ...localeWords])];
}
