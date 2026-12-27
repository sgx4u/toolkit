import type { MarkdownSegmentType } from "./markdown-blocks.util.js";

/** A box, and the white space after it. */
const taskExpression = /^\[([ xX])\](?:[ \t]+|$)/;

/** A list marker and the space after it, at the end of what is before a box. */
const markerExpression = /(?:[-+*]|\d[.)])[ \t]+$/;

/** The box of a task, and the rest of its paragraph. */
export type MarkdownTaskBoxType = {
    isDone: boolean;
    /** The lines of the paragraph after the box. */
    segments: readonly MarkdownSegmentType[];
};

/**
 * The task box that starts a paragraph of a list item, or `undefined`. The box
 * stands on the line of the list marker and has text after it. `lines` are the
 * lines of the document.
 *
 * @example
 * readTaskBox([{ row: 0, column: 2, text: "[x] a" }], ["- [x] a"])
 * // { isDone: true, segments: [{ row: 0, column: 6, text: "a" }] }
 */
export function readTaskBox(
    segments: readonly MarkdownSegmentType[],
    lines: readonly string[],
): MarkdownTaskBoxType | undefined {
    const first = segments[0];
    const box = first && taskExpression.exec(first.text);
    if (!box) return undefined;
    // A quote between the marker and the box makes it no task.
    const before = lines[first.row]!.slice(0, first.column);
    if (!markerExpression.test(before)) return undefined;

    const text = first.text.slice(box[0].length);
    const rest = segments.slice(1);
    if (text.trim() !== "") {
        rest.unshift({ ...first, column: first.column + box[0].length, text });
    }

    return rest.length === 0
        ? undefined
        : { isDone: box[1] !== " ", segments: rest };
}
