import { splitGraphemes } from "../split-graphemes/split-graphemes.js";
import { isEmojiGrapheme } from "../utils/emoji.util.js";

/**
 * Reports whether the text contains an emoji grapheme.
 *
 * A grapheme is an emoji when it is a keycap, a flag, shown as an emoji by
 * default, or followed by U+FE0F. A picture from the symbol and pictograph
 * blocks typed without U+FE0F counts too, such as `❤`, `☀`, `✈` and `⚠`.
 * Other characters that are text by default do not: digits, `#`, `*`, `©`,
 * `®`, `™`, `‼`, `⁉`, `ℹ`, `Ⓜ`, arrows, `⌨`, `⏏`, `▶`, `◀`, squares such
 * as `▪` and `◻`, `〰`, `〽`, `㊗`, `㊙`, `♥` and the other card suits, `✔`,
 * `✖`, `✳`, `✴`, `❇`, `♀` and `♂`. ZWJ sequences, skin tones and flags count
 * as one grapheme. Which characters are emoji comes from the Unicode version
 * of the runtime, so on an older one the latest emoji of `listEmojis` can
 * give `false`. Empty text is `false`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * hasEmoji("hi 😀") // true
 * hasEmoji("\u2764") // true
 * hasEmoji("©") // false
 * hasEmoji("1") // false
 * @see {@link extractEmojis} Lists the emoji graphemes.
 * @see {@link removeEmojis} Drops the emoji graphemes.
 */
export function hasEmoji(text: string): boolean {
    for (const grapheme of splitGraphemes(text)) {
        if (isEmojiGrapheme(grapheme)) return true;
    }

    return false;
}
