import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import type { GetSubstringBetweenArgumentsType } from "./get-substring-between.type.js";

/**
 * Returns the text between the first `start` and the next `end`.
 *
 * `missing` chooses `""` or the whole text when either marker is absent. A
 * marker that starts or ends inside a grapheme is skipped. The point
 * between `\r` and `\n` still counts as a boundary. Nothing throws and no
 * input is mutated.
 *
 * @example
 * getSubstringBetween({ text: "a[b]c", start: "[", end: "]" }) // "b"
 * getSubstringBetween({ text: "abc", start: "[", end: "]" }) // ""
 * getSubstringBetween({ text: "abc", start: "[", end: "]", missing: "whole" }) // "abc"
 * @see {@link getSubstringAfter} Returns the text after the first separator.
 * @see {@link getSubstringBefore} Returns the text before the first separator.
 */
export function getSubstringBetween({
    text,
    start,
    end,
    missing = "empty",
}: GetSubstringBetweenArgumentsType): string {
    const isBoundary = createBoundaryTest(text);
    const startIndex = findWholeGraphemeMatch({
        haystack: text,
        search: start,
        isBoundary,
    });
    const fallback = missing === "whole" ? text : "";
    if (startIndex === -1) return fallback;

    const from = startIndex + start.length;
    const endIndex = findWholeGraphemeMatch({
        haystack: text,
        search: end,
        fromIndex: from,
        isBoundary,
    });
    if (endIndex === -1) return fallback;

    return text.slice(from, endIndex);
}
