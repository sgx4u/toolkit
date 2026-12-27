import { splitIntoUnits } from "../utils/units.util.js";

/**
 * Splits `text` into grapheme clusters.
 *
 * Family emoji, flags, and combining marks stay together. A lone surrogate
 * is one grapheme. The result is a separate array. Empty text gives `[]`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * splitGraphemes("a😀") // ["a", "😀"]
 * splitGraphemes("e\u0301") // ["e\u0301"]
 * splitGraphemes("") // []
 * @see {@link getStringLength} Counts the units of text.
 * @see {@link reverseString} Reverses text without splitting graphemes.
 * @see {@link getNgrams} Returns overlapping groups of units.
 */
export function splitGraphemes(text: string): string[] {
    return splitIntoUnits(text, "grapheme");
}
