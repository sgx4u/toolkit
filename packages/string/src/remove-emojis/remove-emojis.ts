import { splitGraphemes } from "../split-graphemes/split-graphemes.js";
import { isEmojiGrapheme } from "../utils/emoji.util.js";

/**
 * Removes emoji graphemes from the text.
 *
 * The same rule as `hasEmoji` decides what an emoji is. Other graphemes
 * stay in order. Nothing throws and no input is mutated.
 *
 * @example
 * removeEmojis("a😀b") // "ab"
 * removeEmojis("© 1") // "© 1"
 * @see {@link hasEmoji} Reports whether any emoji is present.
 * @see {@link extractEmojis} Lists the emoji graphemes.
 */
export function removeEmojis(text: string): string {
    let result = "";
    for (const grapheme of splitGraphemes(text)) {
        if (!isEmojiGrapheme(grapheme)) result += grapheme;
    }

    return result;
}
