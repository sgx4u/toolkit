import type { DiffRowType } from "../get-diff-rows/get-diff-rows.type.js";
import type {
    UnifiedDiffFileType,
    UnifiedDiffHunkType,
} from "../parse-unified-diff/parse-unified-diff.type.js";
import { addReplacedRows, toSide } from "../utils/rows.util.js";

/**
 * Returns the rows of a side by side or inline diff view for one file of a
 * patch, hunk by hunk, when the two texts are not at hand.
 *
 * The rows are those of {@link getDiffRows}: removed and added lines that
 * replace each other share a `"change"` row with the changed words marked,
 * and the line numbers are those the hunk states. The list has one entry for
 * each hunk of the file, so the lines a patch leaves out are the gaps between
 * two entries. A file without hunks, such as a rename or a binary file,
 * returns `[]`.
 *
 * A `\r` at the end of a line is left out. A line that only gained or lost its
 * line break, or changed its `\r`, is a `"change"` row whose parts are all
 * `"equal"`. Nothing throws and no input is mutated.
 *
 * @returns The rows of each hunk, in the order of the patch.
 * @example
 * const [file] = parseUnifiedDiff("@@ -7 +7 @@\n-a = 1\n+a = 2\n")
 * file && getUnifiedDiffRows(file)
 * // [[{ type: "change", first: { lineNumber: 7, parts: [{ type: "equal", text: "a = " }, { type: "delete", text: "1" }] }, second: { lineNumber: 7, parts: [{ type: "equal", text: "a = " }, { type: "insert", text: "2" }] } }]]
 * @see {@link parseUnifiedDiff} Reads the files of a patch.
 * @see {@link getDiffRows} Returns the rows of two texts.
 */
export function getUnifiedDiffRows(
    file: Pick<UnifiedDiffFileType, "hunks">,
): DiffRowType[][] {
    // Made once for all hunks, and here so that importing does no work.
    const segmenter = new Intl.Segmenter("en", { granularity: "word" });

    return file.hunks.map((hunk) => listHunkRows(hunk, segmenter));
}

/** The rows of one hunk. */
function listHunkRows(
    { oldStart, newStart, lines }: UnifiedDiffHunkType,
    segmenter: Intl.Segmenter,
): DiffRowType[] {
    const rows: DiffRowType[] = [];
    let first: string[] = [];
    let second: string[] = [];
    let firstIndex = oldStart - 1;
    let secondIndex = newStart - 1;
    const addBlock = (): void => {
        addReplacedRows(rows, {
            first,
            second,
            firstIndex,
            secondIndex,
            segmenter,
        });
        firstIndex += first.length;
        secondIndex += second.length;
        first = [];
        second = [];
    };
    for (const line of lines) {
        const text = line.text.endsWith("\r")
            ? line.text.slice(0, -1)
            : line.text;
        if (line.type === "remove") first.push(text);
        else if (line.type === "add") second.push(text);
        else {
            addBlock();
            rows.push({
                type: "equal",
                first: toSide(firstIndex, "equal", text),
                second: toSide(secondIndex, "equal", text),
            });
            firstIndex += 1;
            secondIndex += 1;
        }
    }

    addBlock();

    return rows;
}
