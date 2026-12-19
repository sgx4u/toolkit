import { localeWordsByLanguage } from "../data/locale-words.data.js";

/**
 * Lists the language codes that have yes and no words.
 *
 * The codes are sorted in ascending order. The list includes `en`, and
 * Norwegian appears under two codes, `nb` and `no`. Every call returns a new
 * array, so a caller may change it without affecting the next call.
 *
 * @example
 * listBooleanLocales().includes("fr") // true
 * listBooleanLocales().includes("no") // true
 * @see {@link getBooleanWords} Returns the yes and no words of one language.
 * @see {@link parseBoolean} Reads a yes or no word in those languages.
 */
export function listBooleanLocales(): string[] {
    return Object.keys(localeWordsByLanguage).sort();
}
