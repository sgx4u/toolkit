import { halfWidthCodePointRanges } from "../data/east-asian-width.data.js";
import { isInRanges } from "../utils/ranges.util.js";

/**
 * Reports whether `text` contains a halfwidth character.
 *
 * Halfwidth katakana and the halfwidth forms in the FF00 block qualify.
 * Ordinary ASCII does not. Empty text is `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * hasHalfWidthCharacter("ｱ") // true
 * hasHalfWidthCharacter("abc") // false
 * @see {@link hasFullWidthCharacter} Reports a wide or fullwidth character.
 * @see {@link getDisplayWidth} Counts the columns of text.
 */
export function hasHalfWidthCharacter(text: string): boolean {
    for (const character of text) {
        if (isInRanges(character.codePointAt(0)!, halfWidthCodePointRanges)) {
            return true;
        }
    }

    return false;
}
