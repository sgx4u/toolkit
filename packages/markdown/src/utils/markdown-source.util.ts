import { splitLinesKeepingBreaks, trimTextLine } from "./lines.util.js";
import type { MarkdownSegmentType } from "./markdown-blocks.util.js";

/** A position in the lines of a document. */
export type PositionType = { row: number; column: number };

/** One change of a document: the part to replace and its new text. */
export type EditType = { start: number; end: number; text: string };

/**
 * Returns the function that gives the offset in `markdown` of a position that
 * `readMarkdownBlocks` reports. `lines` are the lines it returns.
 *
 * @example
 * createOffsetReader("a\nbc", ["a", "bc"])({ row: 1, column: 1 }) // 3
 */
export function createOffsetReader(
    markdown: string,
    lines: readonly string[],
): (position: PositionType) => number {
    const bom = markdown.startsWith("\uFEFF") ? 1 : 0;
    const written = splitLinesKeepingBreaks(markdown.slice(bom));
    const lineStarts = [bom];
    // Read once per line, however many positions a line has.
    const textLengths: number[] = [];
    for (const line of written) {
        lineStarts.push(lineStarts.at(-1)! + line.length);
        textLengths.push(line.replace(/[\r\n]+$/, "").length);
    }

    // Tabs are widened only before the text, so the difference in length
    // moves a column of the text back to where it is written.
    return ({ row, column }) => {
        const widened = lines[row]!.length - textLengths[row]!;

        return lineStarts[row]! + Math.max(0, column - widened);
    };
}

/**
 * The offset at which each line of a block starts in its joined text.
 *
 * @example
 * findLineOffsets("a\nb") // [0, 2]
 */
export function findLineOffsets(text: string): number[] {
    const offsets = [0];
    let index = text.indexOf("\n");
    while (index !== -1) {
        offsets.push(index + 1);
        index = text.indexOf("\n", index + 1);
    }

    return offsets;
}

/**
 * The row and column of an offset in the joined text of a block.
 *
 * @example
 * findPosition([0], [{ row: 2, column: 1, text: "ab" }], 1)
 * // { row: 2, column: 2 }
 */
export function findPosition(
    offsets: readonly number[],
    segments: readonly MarkdownSegmentType[],
    offset: number,
): PositionType {
    let low = 0;
    let high = offsets.length - 1;
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (offsets[middle]! <= offset) low = middle;
        else high = middle - 1;
    }

    const { row, column } = segments[low]!;

    return { row, column: column + offset - offsets[low]! };
}

/**
 * The lines of a block without the white space around them, joined.
 *
 * @example
 * joinTextLines([{ row: 0, column: 0, text: "a " }]) // "a"
 */
export function joinTextLines(
    segments: readonly MarkdownSegmentType[],
): string {
    return segments.map(({ text }) => trimTextLine(text)).join("\n");
}

/**
 * The document with each edit made. No two edits may overlap.
 *
 * @example
 * applyEdits("a b", [{ start: 2, end: 3, text: "c" }]) // "a c"
 */
export function applyEdits(
    markdown: string,
    edits: readonly EditType[],
): string {
    const parts: string[] = [];
    let copied = 0;
    for (const { start, end, text } of [...edits].sort(
        (first, second) => first.start - second.start,
    )) {
        parts.push(markdown.slice(copied, start), text);
        copied = end;
    }

    parts.push(markdown.slice(copied));

    return parts.join("");
}
