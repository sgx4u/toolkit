import { splitGraphemes } from "../split-graphemes/split-graphemes.js";
import { isEmojiGrapheme } from "../utils/emoji.util.js";

/**
 * Lists the emoji graphemes of the text.
 *
 * The same rule as `hasEmoji` decides what an emoji is. Matches are
 * returned in order. An input with no emoji returns `[]`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * extractEmojis("a😀b🇺🇸") // ["😀", "🇺🇸"]
 * extractEmojis("none") // []
 * @see {@link hasEmoji} Reports whether any emoji is present.
 * @see {@link removeEmojis} Drops the emoji graphemes.
 */
export function extractEmojis(text: string): string[] {
    return splitGraphemes(text).filter((grapheme) => isEmojiGrapheme(grapheme));
}
