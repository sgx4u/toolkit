import { toCount } from "../utils/count.util.js";
import { diffTokens } from "../utils/diff.util.js";
import type { DiffTextPartKindType } from "../diff-text/diff-text.type.js";
import type { FormatUnifiedDiffArgumentsType } from "./format-unified-diff.type.js";

/** One line of the comparison, with its `\n` when it has one. */
type DiffLineType = {
    kind: DiffTextPartKindType;
    text: string;
    /** How many lines of the first text come before this one. */
    firstBefore: number;
    /** How many lines of the second text come before this one. */
    secondBefore: number;
};

/**
 * Writes the unified diff of `first` and `second`, the format of `git diff`
 * and `diff -u`.
 *
 * The edit is the one {@link diffText} finds, over lines that end at `\n`
 * only, as git reads them. Two equal texts return `""`. Otherwise the result
 * starts with `---` and `+++` lines and one or more hunks. A hunk length of
 * `1` is written without `,1`. An empty side uses start `0` and length `0`.
 * Hunks whose context touches or overlaps are joined. A last line without
 * `\n` is followed by `\ No newline at end of file`. A `\r` is part of its
 * line, so applying the result to `first` gives `second` exactly. Nothing
 * throws and no input is mutated.
 *
 * @example
 * formatUnifiedDiff({ first: "a\nb\n", second: "a\nc\n" })
 * // "--- first\n+++ second\n@@ -1,2 +1,2 @@\n a\n-b\n+c\n"
 * formatUnifiedDiff({ first: "same", second: "same" }) // ""
 * @see {@link diffText} Returns the line, word or grapheme parts of a comparison.
 * @see {@link parseUnifiedDiff} Reads a unified diff this function writes.
 * @see {@link stringifyUnifiedDiff} Writes parsed files back as a patch.
 * @see {@link applyUnifiedDiff} Applies a unified diff to the first text.
 */
export function formatUnifiedDiff({
    first,
    second,
    firstName = "first",
    secondName = "second",
    contextLines = 3,
}: FormatUnifiedDiffArgumentsType): string {
    if (first === second) return "";

    const context = toCount(contextLines);
    const hunks = groupHunks(readDiffLines(first, second), context);
    let result = `--- ${firstName}\n+++ ${secondName}\n`;
    for (const hunk of hunks) {
        result += formatHunk(hunk);
    }

    return result;
}

/** Every line of the comparison, in order. */
function readDiffLines(first: string, second: string): DiffLineType[] {
    const lines: DiffLineType[] = [];
    let firstBefore = 0;
    let secondBefore = 0;
    for (const part of diffTokens(
        splitAtNewlines(first),
        splitAtNewlines(second),
    )) {
        for (const text of splitAtNewlines(part.text)) {
            lines.push({ kind: part.type, text, firstBefore, secondBefore });
            if (part.type !== "insert") firstBefore += 1;
            if (part.type !== "delete") secondBefore += 1;
        }
    }

    return lines;
}

/** The lines of `text`, each with its `\n`. A `\r` never ends a line. */
function splitAtNewlines(text: string): string[] {
    return text.match(/[^\n]*\n|[^\n]+$/gu) ?? [];
}

/** Hunks of `lines`, each expanded by `context` and joined when they touch. */
function groupHunks(
    lines: readonly DiffLineType[],
    context: number,
): DiffLineType[][] {
    const ranges: { start: number; end: number }[] = [];
    for (const [index, line] of lines.entries()) {
        if (line.kind === "equal") continue;
        const start = Math.max(0, index - context);
        const end = Math.min(lines.length, index + context + 1);
        const last = ranges[ranges.length - 1];
        if (last !== undefined && start <= last.end) last.end = end;
        else ranges.push({ start, end });
    }

    return ranges.map((range) => lines.slice(range.start, range.end));
}

/** One hunk, including its `@@` header. */
function formatHunk(hunk: readonly DiffLineType[]): string {
    const { firstBefore, secondBefore } = hunk[0]!;
    const firstCount = hunk.filter((line) => line.kind !== "insert").length;
    const secondCount = hunk.filter((line) => line.kind !== "delete").length;
    let result = `@@ -${formatRange(firstBefore, firstCount)} +${formatRange(secondBefore, secondCount)} @@\n`;
    for (const { kind, text } of hunk) {
        result += kind === "equal" ? " " : kind === "delete" ? "-" : "+";
        result += text;
        if (!text.endsWith("\n")) result += "\n\\ No newline at end of file\n";
    }

    return result;
}

/**
 * `start,count`, without `,1`. A side with no line names the line before the
 * hunk, and any other side its own first line.
 */
function formatRange(before: number, count: number): string {
    if (count === 0) return `${String(before)},0`;
    if (count === 1) return String(before + 1);

    return `${String(before + 1)},${String(count)}`;
}
