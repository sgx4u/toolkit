import { getEmojiCatalog } from "../utils/emoji-catalog.util.js";
import type { EmojiType, ListEmojisOptionsType } from "./list-emojis.type.js";

/**
 * Lists every emoji in the order of an emoji picker.
 *
 * The order and the groups are those of Unicode Emoji 18.0. An emoji with
 * skin tones is listed once, without a tone. Each call gives a separate
 * list. Nothing throws and no input is mutated. A device with an older
 * Unicode version may not be able to show the latest emoji: pass
 * `maximumVersion` to leave them out.
 *
 * @example
 * listEmojis()[0]
 * // { emoji: "😀", name: "grinning face", group: "Smileys & Emotion",
 * //   shortcodes: ["grinning"], hasSkinTones: false,
 * //   version: 1 }
 * @see {@link searchEmojis} Finds emoji by what a user types.
 * @see {@link setEmojiSkinTone} Gives an emoji of the list a skin tone.
 */
export function listEmojis(options: ListEmojisOptionsType = {}): EmojiType[] {
    const { group, maximumVersion = Number.POSITIVE_INFINITY } = options;

    return getEmojiCatalog()
        .filter(
            (item) =>
                (group === undefined || item.group === group) &&
                item.version <= maximumVersion,
        )
        .map((item) => ({ ...item, shortcodes: [...item.shortcodes] }));
}
