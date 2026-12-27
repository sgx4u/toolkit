import { stripDiacritics } from "../utils/diacritics.util.js";

/**
 * Removes the diacritics of Latin letters and maps a few of them to ASCII.
 *
 * `Å` becomes `A` and `ß` becomes `ss`. Text in other scripts is returned
 * as it was, because a mark there can make another letter: Russian `й` is
 * not `и`. Nothing throws and no input is mutated.
 *
 * @decision `ħ`, `ŧ` and `ŋ` become `h`, `t` and `ng`, as in `transliterate`.
 * @example
 * removeDiacritics("Café") // "Cafe"
 * removeDiacritics("Å") // "A"
 * removeDiacritics("ß") // "ss"
 * @see {@link slugify} Builds a slug after the same Latin stripping.
 * @see {@link transliterate} Maps other scripts to Latin letters.
 */
export function removeDiacritics(text: string): string {
    return stripDiacritics(text);
}
