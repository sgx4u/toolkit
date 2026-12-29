import { emojiShortcodeTable } from "../data/emoji-shortcodes.data.js";
import { removeVariationSelectors } from "./emoji-key.util.js";

let shortcodesByEmoji: Map<string, string[]> | undefined;

/**
 * Maps each emoji, without U+FE0F, to its shortcodes.
 *
 * The preferred shortcode comes first. The map is shared: do not change it.
 *
 * @example
 * getShortcodesByEmoji().get("👍") // ["+1", "thumbsup"]
 */
export function getShortcodesByEmoji(): Map<string, string[]> {
    if (shortcodesByEmoji !== undefined) return shortcodesByEmoji;

    const table = new Map<string, string[]>();
    for (const line of emojiShortcodeTable.split("\n")) {
        const [alias = "", emoji = ""] = line.split("\t");
        const key = removeVariationSelectors(emoji);
        const aliases = table.get(key);
        if (aliases === undefined) table.set(key, [alias]);
        else aliases.push(alias);
    }

    shortcodesByEmoji = table;

    return table;
}
