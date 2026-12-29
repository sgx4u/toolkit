import { skinToneModifiers } from "../constants/skin-tones.constant.js";
import { emojiSkinToneTable } from "../data/emoji-skin-tones.data.js";

/** An emoji that takes a skin tone. */
export type SkinToneEntryType = {
    /** The emoji without a tone. */
    base: string;
    /** The form with one tone for everybody, with `*` for the tone. */
    template: string;
};

const ignoredExpression = /\uFE0F|[\u{1F3FB}-\u{1F3FF}]/gu;

let entries: Map<string, SkinToneEntryType> | undefined;

/**
 * Finds the skin-tone forms of an emoji, with or without a tone or U+FE0F.
 *
 * `undefined` means that the text is not an emoji that takes a skin tone.
 *
 * @example
 * findSkinToneEntry("👋🏽") // { base: "👋", template: "👋*" }
 * findSkinToneEntry("😀") // undefined
 */
export function findSkinToneEntry(
    emoji: string,
): SkinToneEntryType | undefined {
    return getEntries().get(emoji.replace(ignoredExpression, ""));
}

/**
 * Writes the form of `entry` in one skin tone.
 *
 * @example
 * writeSkinTone({ base: "👋", template: "👋*" }, "dark") // "👋🏿"
 */
export function writeSkinTone(
    entry: SkinToneEntryType,
    tone: keyof typeof skinToneModifiers,
): string {
    return entry.template.replaceAll("*", skinToneModifiers[tone]);
}

/** Builds the skin-tone map on first use. */
function getEntries(): Map<string, SkinToneEntryType> {
    if (entries !== undefined) return entries;

    const table = new Map<string, SkinToneEntryType>();
    for (const line of emojiSkinToneTable.split("\n")) {
        const [base = "", template = "", ...aliases] = line.split("\t");
        const entry = { base, template };
        for (const form of [base, template.replaceAll("*", ""), ...aliases]) {
            table.set(form.replace(ignoredExpression, ""), entry);
        }
    }

    entries = table;

    return table;
}
