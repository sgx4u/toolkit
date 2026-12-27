import type { StringUnitType } from "../types/string-unit.type.js";
import { getSegmenter } from "./segmenter.util.js";

/**
 * Splits text into graphemes, code points or code units, as a new array.
 *
 * Graphemes come from `Intl.Segmenter`, so a family emoji, a flag, a letter
 * with combining marks and `\r\n` are each one unit. A lone surrogate is one
 * unit in every mode. At most `maximumCount` units are read, so a caller that
 * needs only the start of a long text does not pay for the rest.
 *
 * @example
 * splitIntoUnits("e\u0301a") // ["e\u0301", "a"]
 * splitIntoUnits("e\u0301a", "codePoint") // ["e", "\u0301", "a"]
 * splitIntoUnits("abc", "grapheme", 2) // ["a", "b"]
 */
export function splitIntoUnits(
    text: string,
    unit: StringUnitType = "grapheme",
    maximumCount: number = Number.MAX_SAFE_INTEGER,
): string[] {
    if (unit === "codeUnit") return text.slice(0, maximumCount).split("");
    if (unit === "codePoint") {
        // A code point is at most two code units.
        const start = text.slice(0, maximumCount * 2);

        return Array.from(start).slice(0, maximumCount);
    }
    // One more character, because a mark there joins the last unit.
    if (isPlainAscii(text.slice(0, maximumCount + 1))) {
        return text.slice(0, maximumCount).split("");
    }

    const units: string[] = [];
    for (const { segment } of getSegmenter("grapheme").segment(text)) {
        if (units.length >= maximumCount) break;
        units.push(segment);
    }

    return units;
}

/**
 * The first grapheme of text, or `""` for empty text. The rest is not split.
 *
 * @example
 * readFirstGrapheme("e\u0301a") // "e\u0301"
 */
export function readFirstGrapheme(text: string): string {
    const start = text.slice(0, 2);
    if (isPlainAscii(start)) return start.charAt(0);

    return getSegmenter("grapheme").segment(text).containing(0)!.segment;
}

/**
 * Counts the units of text without building the list where it can.
 *
 * @example
 * countUnits("👨‍👩‍👧") // 1
 * countUnits("👨‍👩‍👧", "codeUnit") // 8
 */
export function countUnits(
    text: string,
    unit: StringUnitType = "grapheme",
): number {
    if (unit === "codeUnit" || (unit === "grapheme" && isPlainAscii(text))) {
        return text.length;
    }

    return splitIntoUnits(text, unit).length;
}

/**
 * Whether every code unit is ASCII and none is a carriage return, so each
 * code unit is one grapheme.
 */
function isPlainAscii(text: string): boolean {
    for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index);
        if (code > 126 || code === 13) return false;
    }

    return true;
}
