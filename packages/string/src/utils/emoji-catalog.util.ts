import { emojiOrderTable } from "../data/emoji-order.data.js";
import { getEmojiName } from "../get-emoji-name/get-emoji-name.js";
import type {
    EmojiGroupType,
    EmojiType,
} from "../list-emojis/list-emojis.type.js";
import { removeVariationSelectors } from "./emoji-key.util.js";
import { getShortcodesByEmoji } from "./shortcode.util.js";
import { findSkinToneEntry } from "./skin-tone.util.js";

let catalog: EmojiType[] | undefined;

/**
 * Every emoji without a skin tone, in the order of Unicode.
 *
 * The list is shared: copy an item before you give it to a caller.
 *
 * @example
 * getEmojiCatalog()[0]?.emoji // "😀"
 */
export function getEmojiCatalog(): EmojiType[] {
    if (catalog !== undefined) return catalog;

    const shortcodes = getShortcodesByEmoji();
    catalog = emojiOrderTable.split("\n").flatMap((line) => {
        const [group = "", emojis = ""] = line.split("\t");

        return emojis.split(" ").map((entry) => {
            const emoji = entry.replace(/[\d.]+$/, "");

            return {
                emoji,
                name: getEmojiName(emoji) ?? "",
                group: group as EmojiGroupType,
                shortcodes:
                    shortcodes.get(removeVariationSelectors(emoji)) ?? [],
                hasSkinTones: findSkinToneEntry(emoji) !== undefined,
                version: Number(entry.slice(emoji.length)),
            };
        });
    });

    return catalog;
}
