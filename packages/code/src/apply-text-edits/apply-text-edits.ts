import { hasOnlyCrlfLineEnds } from "../utils/line-end.util.js";
import { findMatches } from "../utils/match.util.js";
import type {
    ApplyTextEditsArgumentsType,
    ApplyTextEditsResultType,
    TextEditType,
} from "./apply-text-edits.type.js";

/** Why one edit cannot be applied. */
type TextEditFailureType =
    | { reason: "not-found" | "empty" }
    | { reason: "ambiguous"; matchCount: number };

/** Where one line of a text starts, where its content ends and where the next line starts. */
type LineRangeType = { start: number; end: number; next: number };

/**
 * Applies "replace this passage with that one" edits to `text`, in order: all
 * of them or none. This is the edit format of a `str_replace` tool.
 *
 * `oldText` is first looked for exactly, also inside a line. Several matches
 * fail unless `replaceAll` is `true`, and matches that overlap each count, so
 * `aa` is ambiguous in `aaa`. Only when there is no exact match are whole lines
 * compared without the white space at their ends; indentation still counts.
 * `newText` replaces those lines, and a byte order mark stays. Such a match
 * must be the only one, also with `replaceAll`, and an `oldText` of white space
 * only gets none. An `oldText` that ends with a line break matches only lines
 * that have one.
 *
 * The exact search compares line ends as written, except that when every line
 * end of `text` is `\r\n`, an `oldText` without `\r` is read with `\r\n`. The
 * comparison of whole lines treats `\n` and `\r\n` as equal.
 *
 * The line breaks of `newText`, `\n` or `\r\n`, are written as those of the
 * lines it replaces, the first as the first and so on, and any further one as
 * the last. When those lines have none, as for a last line without a break,
 * they are written as the first line break of `text`, and as they are when
 * `text` has none. So an edit cannot change the line ends of a text.
 *
 * Characters are compared as they are, with no case folding and no Unicode
 * normalization. An empty list of edits returns `text`. Nothing throws and no
 * input is mutated.
 *
 * @returns `{ applied: true, text }`, or
 * `{ applied: false, editIndex, reason }` with `matchCount` when the reason is
 * `"ambiguous"`.
 * @example
 * applyTextEdits({ text: "const a = 1;\n", edits: [{ oldText: "a = 1", newText: "a = 2" }] })
 * // { applied: true, text: "const a = 2;\n" }
 * applyTextEdits({ text: "x x", edits: [{ oldText: "x", newText: "y" }] })
 * // { applied: false, editIndex: 0, reason: "ambiguous", matchCount: 2 }
 * applyTextEdits({ text: "x x", edits: [{ oldText: "x", newText: "y", replaceAll: true }] })
 * // { applied: true, text: "y y" }
 * @see {@link applyUnifiedDiff} Applies the hunks of a unified diff.
 * @see {@link applyV4aDiff} Applies the V4A diff of an `apply_patch` tool.
 */
export function applyTextEdits({
    text,
    edits,
}: ApplyTextEditsArgumentsType): ApplyTextEditsResultType {
    const isCrlf = hasOnlyCrlfLineEnds(text);
    const firstBreak = /\r?\n/u.exec(text)?.[0];
    let result = text;
    for (const [editIndex, edit] of edits.entries()) {
        const applied = applyTextEdit(
            result,
            isCrlf ? toCrlfEdit(edit) : edit,
            firstBreak,
        );
        if (typeof applied !== "string") {
            return { applied: false, editIndex, ...applied };
        }

        result = applied;
    }

    return { applied: true, text: result };
}

/** The edit with an `oldText` of `\r\n` line ends, unless it has a `\r`. */
function toCrlfEdit(edit: TextEditType): TextEditType {
    const { oldText } = edit;
    if (oldText.includes("\r")) return edit;

    return { ...edit, oldText: oldText.replaceAll("\n", "\r\n") };
}

/** The text after one edit, or why it cannot be applied. */
function applyTextEdit(
    text: string,
    { oldText, newText, replaceAll }: TextEditType,
    firstBreak: string | undefined,
): string | TextEditFailureType {
    if (oldText === "") return text === "" ? newText : { reason: "empty" };
    const starts = findMatches(text, oldText);
    if (starts.length === 0) {
        return replaceLines(text, oldText, newText, firstBreak);
    }
    if (replaceAll !== true && starts.length > 1) {
        return { reason: "ambiguous", matchCount: starts.length };
    }

    const parts: string[] = [];
    let done = 0;
    // The next line break at or after a match; it only moves forward, so a long
    // line with many matches is searched once.
    let newline = text.indexOf("\n");
    for (const start of starts) {
        if (start < done) continue;
        parts.push(text.slice(done, start));
        done = start + oldText.length;
        if (newline >= 0 && newline < start) {
            newline = text.indexOf("\n", start);
        }

        const breaks = listBreaks(text, newline, done);
        const written = withBreaks(newText, breaks, firstBreak);
        // A match that starts inside a `\r\n` leaves its `\r` in front.
        const isSplit =
            text[start] === "\n" &&
            text[start - 1] === "\r" &&
            written.startsWith("\r\n");
        parts.push(isSplit ? written.slice(1) : written);
    }

    parts.push(text.slice(done));

    return parts.join("");
}

/**
 * Replaces the one run of whole lines that equals `oldText` when the white
 * space at the end of each line is left out. A byte order mark stays.
 */
function replaceLines(
    text: string,
    oldText: string,
    newText: string,
    firstBreak: string | undefined,
): string | TextEditFailureType {
    const mark = text.startsWith("\uFEFF") ? "\uFEFF" : "";
    const body = text.slice(mark.length);
    const unmarked = (value: string) =>
        value.slice(value.startsWith(mark) ? mark.length : 0);
    const wanted = unmarked(oldText)
        .split(/\r?\n/u)
        .map((line) => line.trimEnd());
    const isEnded = oldText.endsWith("\n");
    if (isEnded) wanted.pop();
    // Blank lines alone would match any blank line of the text.
    if (wanted.every((line) => line === "")) return { reason: "not-found" };

    const ranges = listLineRanges(body);
    const lines = ranges.map(({ start, end }) =>
        body.slice(start, end).trimEnd(),
    );
    const matches = findMatches(lines, wanted)
        .map((index) => ranges.slice(index, index + wanted.length))
        .filter((found) => {
            const last = found.at(-1) as LineRangeType;

            return !isEnded || last.next > last.end;
        });
    const [match] = matches;
    if (match === undefined) return { reason: "not-found" };
    if (matches.length > 1) {
        return { reason: "ambiguous", matchCount: matches.length };
    }

    const { start } = match[0] as LineRangeType;
    const last = match.at(-1) as LineRangeType;
    const breaks = match
        .map(({ end, next }) => body.slice(end, next))
        .filter((lineBreak) => lineBreak !== "");
    const written = withBreaks(
        start === 0 ? unmarked(newText) : newText,
        breaks,
        firstBreak,
    );

    return (
        mark +
        body.slice(0, start) +
        written +
        body.slice(isEnded ? last.next : last.end)
    );
}

/**
 * The line breaks of the lines from the one that ends at `newline` to the one
 * that holds the character before `end`.
 */
function listBreaks(text: string, newline: number, end: number): string[] {
    const breaks: string[] = [];
    for (let at = newline; at >= 0; at = text.indexOf("\n", at + 1)) {
        breaks.push(text[at - 1] === "\r" ? "\r\n" : "\n");
        if (at >= end - 1) break;
    }

    return breaks;
}

/**
 * `newText` with each line break written as the one of `breaks` in the same
 * place, else as the last of them, else as `firstBreak`.
 */
function withBreaks(
    newText: string,
    breaks: readonly string[],
    firstBreak: string | undefined,
): string {
    let index = 0;

    return newText.replace(
        /\r?\n/gu,
        (written) =>
            breaks[Math.min(index++, breaks.length - 1)] ??
            firstBreak ??
            written,
    );
}

/** The lines of `text`; the content of a line has no `\n` or `\r\n`. */
function listLineRanges(text: string): LineRangeType[] {
    const ranges: LineRangeType[] = [];
    let start = 0;
    while (start < text.length) {
        const newline = text.indexOf("\n", start);
        if (newline < 0) {
            ranges.push({ start, end: text.length, next: text.length });
            break;
        }

        const end = text[newline - 1] === "\r" ? newline - 1 : newline;
        ranges.push({ start, end, next: newline + 1 });
        start = newline + 1;
    }

    return ranges;
}
