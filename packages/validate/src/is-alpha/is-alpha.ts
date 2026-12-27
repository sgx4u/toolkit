import { readTextArguments } from "../utils/arguments.util.js";
import { isLetterText, readLetterLocale } from "../utils/letter-script.util.js";
import type { IsAlphaArgumentsType } from "./is-alpha.type.js";

/**
 * Reports whether every grapheme in the text is a letter.
 *
 * The call takes the text itself or one arguments object. `"ascii"` as
 * `locale` allows only `A-Z` and `a-z`. A known language tag allows that
 * language's usual script plus combining marks. An unknown language, a
 * malformed locale and an omitted locale allow a letter of any script. A
 * zero-width joiner or non-joiner after a letter is allowed, except with
 * `"ascii"`, as Persian and Indic words use them.
 * Empty text, a digit, a space and a lone combining mark give `false`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * isAlpha("Héllo") // true
 * isAlpha("") // false
 * isAlpha({ text: "abc", locale: "ascii" }) // true
 * isAlpha({ text: "Привет", locale: "ru" }) // true
 * isAlpha({ text: "Hello", locale: "ru" }) // false
 * @see {@link isAlphanumeric} Allows decimal digits as well as letters.
 * @see {@link isAscii} Checks that every code unit is ASCII.
 * @see {@link isSlug} Checks a hyphenated slug of letters and digits.
 */
export function isAlpha(input: string | IsAlphaArgumentsType): boolean {
    const { text, locale } = readTextArguments<IsAlphaArgumentsType>(input);

    return isLetterText(text, readLetterLocale(locale), false);
}
