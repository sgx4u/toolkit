import { splitIntoUnits } from "./units.util.js";

/**
 * Returns the UTF-8 byte length of `text`.
 *
 * A lone surrogate is counted as the three bytes of the replacement
 * character, the same way `TextEncoder` writes it.
 *
 * @example
 * countUtf8Bytes("é") // 2
 */
export function countUtf8Bytes(text: string): number {
    return new TextEncoder().encode(text).length;
}

/**
 * Takes the longest run of whole graphemes from the start of `text` whose
 * UTF-8 size is at most `maximumBytes`.
 *
 * @example
 * fitUtf8Graphemes("éé", 3) // "é"
 */
export function fitUtf8Graphemes(text: string, maximumBytes: number): string {
    if (maximumBytes <= 0) return "";

    // A grapheme takes at least one byte.
    const graphemes = splitIntoUnits(text, "grapheme", maximumBytes);
    let kept = "";
    let keptBytes = 0;
    for (const grapheme of graphemes) {
        const graphemeBytes = countUtf8Bytes(grapheme);
        if (keptBytes + graphemeBytes > maximumBytes) break;

        kept += grapheme;
        keptBytes += graphemeBytes;
    }

    return kept;
}
