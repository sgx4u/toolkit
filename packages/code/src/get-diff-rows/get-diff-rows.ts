import { toCount } from "../utils/count.util.js";
import { diffTokens } from "../utils/diff.util.js";
import { addReplacedRows, toSide } from "../utils/rows.util.js";
import type {
    DiffRowType,
    GetDiffRowsArgumentsType,
} from "./get-diff-rows.type.js";

/**
 * Compares two texts by line and returns the rows of a side by side or inline
 * diff view, with the changed words of each replaced line marked.
 *
 * Each row is `{ type, first, second }`: `"equal"` and `"change"` rows have
 * both sides, a `"delete"` row only `first` and an `"insert"` row only
 * `second`. A side is `{ lineNumber, parts }`. In a `"change"` row the parts
 * are the ones {@link diffText} finds by word between the two lines.
 *
 * Where lines are replaced, the removed and added lines that share at least
 * half of their words are paired, in order. The lines between such pairs are
 * paired by position, and what is left over is deleted or inserted. A block
 * of more than 10,000 possible pairs is paired by position only.
 *
 * A line ends at `\n` or `\r\n`. Line breaks are not compared, so a CRLF and
 * an LF line are equal, and a missing final line break is no change.
 * `ignoreWhitespace` leaves whitespace out of the comparison of lines too. Two
 * empty texts return `[]`. Above 3,000 inserted and deleted lines, everything
 * between the shared start and the shared end counts as replaced. Nothing
 * throws and no input is mutated.
 *
 * @returns The rows from the top of the texts to the bottom.
 * @example
 * getDiffRows({ first: "a = 1\n", second: "a = 2\n" })
 * // [{ type: "change", first: { lineNumber: 1, parts: [{ type: "equal", text: "a = " }, { type: "delete", text: "1" }] }, second: { lineNumber: 1, parts: [{ type: "equal", text: "a = " }, { type: "insert", text: "2" }] } }]
 * getDiffRows({ first: "a\nb\n", second: "a\nb\nc\n", contextLines: 0 })
 * // [{ type: "insert", second: { lineNumber: 3, parts: [{ type: "insert", text: "c" }] } }]
 * getDiffRows({ first: "a=1\n", second: "  a = 1\n", ignoreWhitespace: true })
 * // [{ type: "equal", first: { lineNumber: 1, parts: [{ type: "equal", text: "a=1" }] }, second: { lineNumber: 1, parts: [{ type: "equal", text: "  a = 1" }] } }]
 * @see {@link diffText} Returns the parts of a comparison without rows.
 * @see {@link getUnifiedDiffRows} Returns the rows of a patch.
 * @see {@link formatUnifiedDiff} Writes the difference as a patch.
 */
export function getDiffRows({
    first,
    second,
    contextLines,
    ignoreWhitespace = false,
}: GetDiffRowsArgumentsType): DiffRowType[] {
    // Made once for all lines, and here so that importing does no work.
    const segmenter = new Intl.Segmenter("en", { granularity: "word" });
    const rows = listRows(splitRowLines(first), splitRowLines(second), {
        segmenter,
        ignoreWhitespace,
    });
    if (contextLines === undefined) return rows;

    return keepContext(rows, toCount(contextLines));
}

/** The lines of `text` without their `\n` or `\r\n`. */
function splitRowLines(text: string): string[] {
    const lines = text.split("\n");
    const last = lines.pop() as string;
    const ended = lines.map((line) =>
        line.endsWith("\r") ? line.slice(0, -1) : line,
    );
    if (last !== "") ended.push(last);

    return ended;
}

/** Every row of the comparison. */
function listRows(
    first: readonly string[],
    second: readonly string[],
    {
        segmenter,
        ignoreWhitespace,
    }: { segmenter: Intl.Segmenter; ignoreWhitespace: boolean },
): DiffRowType[] {
    const rows: DiffRowType[] = [];
    let firstIndex = 0;
    let secondIndex = 0;
    let removed = 0;
    let added = 0;
    const addBlock = (): void => {
        addReplacedRows(rows, {
            first: first.slice(firstIndex, firstIndex + removed),
            second: second.slice(secondIndex, secondIndex + added),
            firstIndex,
            secondIndex,
            segmenter,
        });
        firstIndex += removed;
        secondIndex += added;
        removed = 0;
        added = 0;
    };
    // Every token ends with `\n`, which no line holds, so the parts can be
    // counted in lines.
    for (const part of diffTokens(
        toTokens(first, ignoreWhitespace),
        toTokens(second, ignoreWhitespace),
    )) {
        const count = part.text.split("\n").length - 1;
        if (part.type === "delete") removed += count;
        else if (part.type === "insert") added += count;
        else {
            addBlock();
            for (let index = 0; index < count; index += 1) {
                rows.push({
                    type: "equal",
                    first: toSide(
                        firstIndex,
                        "equal",
                        first[firstIndex] as string,
                    ),
                    second: toSide(
                        secondIndex,
                        "equal",
                        second[secondIndex] as string,
                    ),
                });
                firstIndex += 1;
                secondIndex += 1;
            }
        }
    }

    addBlock();

    return rows;
}

/** One token for each line: what is compared, with `\n` at its end. */
function toTokens(
    lines: readonly string[],
    ignoreWhitespace: boolean,
): string[] {
    return lines.map((line) =>
        ignoreWhitespace ? `${line.replace(/\s+/gu, "")}\n` : `${line}\n`,
    );
}

/** The changed rows and `contextLines` equal rows on each side of them. */
function keepContext(
    rows: readonly DiffRowType[],
    contextLines: number,
): DiffRowType[] {
    const isKept = new Uint8Array(rows.length);
    let marked = 0;
    for (const [index, row] of rows.entries()) {
        if (row.type === "equal") continue;
        const end = Math.min(rows.length, index + contextLines + 1);
        marked = Math.max(marked, index - contextLines, 0);
        for (; marked < end; marked += 1) isKept[marked] = 1;
    }

    return rows.filter((_row, index) => isKept[index] === 1);
}
