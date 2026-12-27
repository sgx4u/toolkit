import { wideCodePointRanges } from "../data/east-asian-width.data.js";
import { emojiExpression } from "../constants/emoji.constant.js";
import { splitAnsiParts } from "./ansi.util.js";
import { isInRanges } from "./ranges.util.js";
import { splitIntoUnits } from "./units.util.js";

/**
 * Marks, format characters, controls, and the Hangul vowels and finals that
 * join the syllable before them.
 */
const ignorableExpression =
    /[\p{Mn}\p{Me}\p{Cf}\p{Cc}\u1160-\u11FF\uD7B0-\uD7FF]/u;

/** ASCII characters that take no column. */
const asciiControlsExpression = /[^ -~]+/gu;

/** One ANSI escape, or one grapheme of the text between escapes. */
export type DisplayPieceType = {
    text: string;
    /** Columns the piece occupies. An escape occupies none. */
    width: number;
    isEscape: boolean;
};

/**
 * Returns the monospaced columns `text` occupies.
 *
 * ANSI escapes are ignored unless `countAnsiEscapeCodes` is true, in which
 * case each of their code units adds 1. The input is not changed.
 *
 * @example
 * measureDisplayWidth("漢") // 2
 */
export function measureDisplayWidth(
    text: string,
    countAnsiEscapeCodes: boolean = false,
): number {
    if (isAsciiWithoutEscape(text)) {
        return text.replace(asciiControlsExpression, "").length;
    }

    let width = 0;
    for (const piece of splitDisplayPieces(text)) {
        width +=
            piece.isEscape && countAnsiEscapeCodes
                ? piece.text.length
                : piece.width;
    }

    return width;
}

/**
 * Splits `text` into pieces that can be kept or dropped whole.
 *
 * The widths add up to the display width of `text`, so a caller that
 * fills a budget adds them instead of measuring a growing string again.
 */
export function splitDisplayPieces(text: string): DisplayPieceType[] {
    return splitAnsiParts(text).flatMap((part): DisplayPieceType[] =>
        part.isEscape
            ? [{ ...part, width: 0 }]
            : splitIntoUnits(part.text, "grapheme").map((piece) => ({
                  text: piece,
                  width: measureGraphemeWidth(piece),
                  isEscape: false,
              })),
    );
}

/** Whether every code unit is ASCII and none is an escape. */
function isAsciiWithoutEscape(text: string): boolean {
    for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index);
        if (code > 127 || code === 0x1b) return false;
    }

    return true;
}

/**
 * Column width of one grapheme.
 *
 * An emoji grapheme, including a ZWJ sequence or a flag pair, is 2 columns
 * as a whole. Any other grapheme sums the widths of its code points, so a
 * combining mark does not add a column.
 */
function measureGraphemeWidth(grapheme: string): number {
    if (emojiExpression.test(grapheme)) return 2;

    let width = 0;
    for (const character of grapheme) {
        width += codePointWidth(character.codePointAt(0) as number);
    }

    return width;
}

/**
 * Column width of one code point that is not part of an emoji grapheme.
 *
 * Combining marks, format characters, and controls add 0. Wide and
 * fullwidth characters add 2. Everything else, including ambiguous
 * characters, adds 1.
 */
function codePointWidth(codePoint: number): number {
    const character = String.fromCodePoint(codePoint);
    if (ignorableExpression.test(character)) return 0;
    if (isInRanges(codePoint, wideCodePointRanges)) return 2;

    return 1;
}
