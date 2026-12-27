import { diffTokens } from "../utils/diff.util.js";
import { splitSegments } from "../utils/segment.util.js";
import type {
    DiffTextArgumentsType,
    DiffTextPartType,
    DiffTextUnitType,
} from "./diff-text.type.js";

/**
 * Compares two texts and returns the parts in order.
 *
 * Each part is `{ type, text }` with `type` `"equal"`, `"insert"` or
 * `"delete"`. Joining every equal and delete text gives `first` exactly.
 * Joining every equal and insert text gives `second` exactly. Neighbouring
 * parts of one type are merged, and a delete is written before an insert.
 * Words are split by the word rules of `Intl.Segmenter`: a run of spaces is
 * one token and a punctuation mark is mostly one of its own, but a dot or an
 * apostrophe between letters or between digits stays in the word, so
 * `obj.name` and `3.14` are one word each. A line keeps its break when lines
 * are compared. The edit is the shortest one up to 3,000 inserted and deleted
 * tokens. Above that, everything between the shared start and the shared end
 * is one delete and one insert. Two empty texts return `[]`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * diffText({ first: "a b", second: "a c" })
 * // [{ type: "equal", text: "a " }, { type: "delete", text: "b" }, { type: "insert", text: "c" }]
 * diffText({ first: "cat", second: "car", unit: "grapheme" })
 * // [{ type: "equal", text: "ca" }, { type: "delete", text: "t" }, { type: "insert", text: "r" }]
 * @see {@link formatUnifiedDiff} Writes the unified diff of two texts by line.
 */
export function diffText({
    first,
    second,
    unit = "word",
}: DiffTextArgumentsType): DiffTextPartType[] {
    return diffTokens(
        splitDiffTokens(first, unit),
        splitDiffTokens(second, unit),
    );
}

/** Splits `text` into the tokens of `unit`, keeping every character. */
function splitDiffTokens(text: string, unit: DiffTextUnitType): string[] {
    if (unit === "line") return splitLinesKeepingBreaks(text);

    // English rules, so the result does not depend on the machine.
    const segmenter = new Intl.Segmenter("en", { granularity: unit });

    return splitSegments(text, segmenter);
}

/**
 * Splits text into lines that keep their own break, so joining them gives
 * the text back.
 *
 * A line break is `\n`, `\r\n` or `\r`. A break at the end adds no empty
 * line, and an empty string has no line.
 */
function splitLinesKeepingBreaks(text: string): string[] {
    return text.match(/[^\r\n]*(?:\r\n|\n|\r)|[^\r\n]+/gu) ?? [];
}
