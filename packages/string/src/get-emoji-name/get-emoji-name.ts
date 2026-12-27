import { emojiNameTable } from "../data/emoji-names.data.js";
import { removeVariationSelectors } from "../utils/emoji-key.util.js";

let names: Map<string, string> | undefined;

/**
 * Returns the English CLDR short name of an emoji.
 *
 * Skin-tone and flag sequences are included, and so are the characters that
 * Unicode lists as emoji but that are mostly text, such as `©` and `✔`, which
 * {@link hasEmoji} does not count. Any other text returns `undefined`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * getEmojiName("😀") // "grinning face"
 * getEmojiName("👍🏻") // "thumbs up: light skin tone"
 * getEmojiName("hello") // undefined
 * @see {@link listEmojis} Lists every emoji with its name.
 * @see {@link replaceEmojiShortcodes} Turns a `:shortcode:` into an emoji.
 */
export function getEmojiName(emoji: string): string | undefined {
    // No emoji of the table is written with U+FE0F.
    return getNames().get(removeVariationSelectors(emoji));
}

/** Builds the name map on first use. */
function getNames(): Map<string, string> {
    names ??= new Map(
        emojiNameTable
            .split("\n")
            .map((line) => line.split("\t") as [string, string]),
    );

    return names;
}
