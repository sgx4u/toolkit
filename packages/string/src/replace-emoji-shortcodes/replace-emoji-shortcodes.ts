import { slackSkinTones } from "../constants/skin-tones.constant.js";
import { emojiShortcodeTable } from "../data/emoji-shortcodes.data.js";
import { splitGraphemes } from "../split-graphemes/split-graphemes.js";
import { findSkinToneEntry, writeSkinTone } from "../utils/skin-tone.util.js";

/** One part of the text to write differently. */
type ReplacementType = {
    start: number;
    end: number;
    value: string;
};

const openingExpression = /(?<![\p{Script=Latin}\p{N}]\p{Mn}*):/uy;
const closedExpression = /(?![\p{Script=Latin}\p{N}])/uy;
const skinToneExpression = /:skin-tone-([2-6]):/uy;
/** Longer than the longest emoji that takes a skin tone, in UTF-16 units. */
const longestTonedEmoji = 32;

let shortcodes: Map<string, string> | undefined;

/**
 * Replaces `:shortcode:` aliases with the matching emoji.
 *
 * Unknown codes stay as they are. So does a code with a Latin letter or a
 * digit directly before its first colon or after its last one, so `urn:a:b`
 * and `12:100:00` do not change; Japanese or Hindi, written without a space
 * there, does not stop one. Slack's `:skin-tone-2:` to `:skin-tone-6:`
 * directly after an emoji, or after its code, sets its skin tone, from light
 * to dark, whatever follows it. Nothing throws and no input is mutated.
 *
 * @example
 * replaceEmojiShortcodes("hello :smile:") // "hello 😄"
 * replaceEmojiShortcodes(":wave::skin-tone-3:") // "👋🏼"
 * replaceEmojiShortcodes(":+1::skin-tone-4:ok") // "👍🏽ok"
 * replaceEmojiShortcodes("a:b:c") // "a:b:c"
 * replaceEmojiShortcodes(":not_a_code:") // ":not_a_code:"
 * @see {@link replaceEmojisWithShortcodes} Writes emoji as shortcodes.
 * @see {@link getEmojiName} Returns the English CLDR name of an emoji.
 */
export function replaceEmojiShortcodes(text: string): string {
    let result = "";
    let copied = 0;
    let index = text.indexOf(":");
    while (index !== -1) {
        const found = readCode(text, index);
        if (found === undefined) {
            index = text.indexOf(":", index + 1);
            continue;
        }

        result += text.slice(copied, found.start) + found.value;
        copied = found.end;
        index = text.indexOf(":", copied);
    }

    return result + text.slice(copied);
}

/** What the code that starts at `index` stands for, when it is one. */
function readCode(text: string, index: number): ReplacementType | undefined {
    const close = text.indexOf(":", index + 1);
    if (close === -1) return undefined;

    const tone = readSkinTone(text, index);
    if (tone !== undefined) return toneEmojiBefore(text, index, tone);

    openingExpression.lastIndex = index;
    closedExpression.lastIndex = close + 1;
    if (!openingExpression.test(text) || !closedExpression.test(text)) {
        return undefined;
    }

    const emoji = getShortcodes().get(text.slice(index + 1, close));
    if (emoji === undefined) return undefined;

    const end = close + 1;
    const following = readSkinTone(text, end);
    const entry = findSkinToneEntry(emoji);
    if (following === undefined || entry === undefined) {
        return { start: index, end, value: emoji };
    }

    return {
        start: index,
        end: end + following.length,
        value: writeSkinTone(entry, following.tone),
    };
}

/** The skin-tone code at `index`, when there is one. */
function readSkinTone(
    text: string,
    index: number,
): { tone: (typeof slackSkinTones)[number]; length: number } | undefined {
    skinToneExpression.lastIndex = index;
    const match = skinToneExpression.exec(text);
    if (match === null) return undefined;

    return {
        tone: slackSkinTones[Number(match[1]) - 2]!,
        length: match[0].length,
    };
}

/** Sets the tone of an emoji that is typed directly before a tone code. */
function toneEmojiBefore(
    text: string,
    index: number,
    code: { tone: (typeof slackSkinTones)[number]; length: number },
): ReplacementType | undefined {
    const before = text.slice(Math.max(0, index - longestTonedEmoji), index);
    const emoji = splitGraphemes(before).at(-1) ?? "";
    const entry = findSkinToneEntry(emoji);
    if (entry === undefined) return undefined;

    return {
        start: index - emoji.length,
        end: index + code.length,
        value: writeSkinTone(entry, code.tone),
    };
}

/** Builds the shortcode map on first use. */
function getShortcodes(): Map<string, string> {
    shortcodes ??= new Map(
        emojiShortcodeTable
            .split("\n")
            .map((line) => line.split("\t") as [string, string]),
    );

    return shortcodes;
}
