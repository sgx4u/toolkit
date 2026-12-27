import { emojiExpression } from "../constants/emoji.constant.js";
import { wideCodePointRanges } from "../data/east-asian-width.data.js";
import { isInRanges } from "../utils/ranges.util.js";

/**
 * Reports whether `text` contains a wide or fullwidth character.
 *
 * Emoji presentation counts, because that emoji occupies two columns.
 * Empty text is `false`. Nothing throws and no input is mutated.
 *
 * @example
 * hasFullWidthCharacter("あ") // true
 * hasFullWidthCharacter("abc") // false
 * @see {@link hasHalfWidthCharacter} Reports a halfwidth character.
 * @see {@link getDisplayWidth} Counts the columns of text.
 */
export function hasFullWidthCharacter(text: string): boolean {
    if (emojiExpression.test(text)) return true;

    for (const character of text) {
        if (isInRanges(character.codePointAt(0)!, wideCodePointRanges)) {
            return true;
        }
    }

    return false;
}
