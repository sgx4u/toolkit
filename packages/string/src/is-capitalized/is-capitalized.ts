import { readFirstGrapheme } from "../utils/units.util.js";

/**
 * Reports whether the first grapheme of the text is an upper-case letter.
 *
 * Later characters are ignored. An empty string returns `false`. A digit,
 * an emoji or a letter with no case returns `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * isCapitalized("Hello") // true
 * isCapitalized("hello") // false
 * isCapitalized("Éclair") // true
 * @see {@link capitalize} Upper-cases the first grapheme.
 * @see {@link uncapitalize} Lower-cases the first grapheme.
 * @see {@link isUpperCase} Reports whether the whole text is upper case.
 * @see {@link isLowerCase} Reports whether the whole text is lower case.
 */
export function isCapitalized(text: string): boolean {
    const first = readFirstGrapheme(text);

    return first === first.toUpperCase() && first !== first.toLowerCase();
}
