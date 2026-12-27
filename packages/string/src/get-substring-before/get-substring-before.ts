import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import type { GetSubstringBeforeArgumentsType } from "./get-substring-before.type.js";

/**
 * Returns the text before the first `separator`.
 *
 * `missing: "empty"` returns `""` when the separator is absent.
 * `missing: "whole"` returns `text`. A separator that starts or ends inside
 * a grapheme is skipped. The point between `\r` and `\n` still counts as a
 * boundary. Nothing throws and no input is mutated.
 *
 * @example
 * getSubstringBefore({ text: "a-b-c", separator: "-" }) // "a"
 * getSubstringBefore({ text: "abc", separator: "-" }) // ""
 * getSubstringBefore({ text: "abc", separator: "-", missing: "whole" }) // "abc"
 * @see {@link getSubstringBeforeLast} Returns the text before the last separator.
 * @see {@link getSubstringAfter} Returns the text after the first separator.
 * @see {@link splitOnce} Splits on the first or last separator.
 * @see {@link getSubstringBetween} Returns the text between two markers.
 */
export function getSubstringBefore({
    text,
    separator,
    missing = "empty",
}: GetSubstringBeforeArgumentsType): string {
    const index = findWholeGraphemeMatch({
        haystack: text,
        search: separator,
        isBoundary: createBoundaryTest(text),
    });
    const fallback = missing === "whole" ? text : "";

    return index === -1 ? fallback : text.slice(0, index);
}
