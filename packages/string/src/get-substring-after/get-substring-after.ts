import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import type { GetSubstringAfterArgumentsType } from "./get-substring-after.type.js";

/**
 * Returns the text after the first `separator`.
 *
 * `missing: "empty"` returns `""` when the separator is absent.
 * `missing: "whole"` returns `text`. A separator that starts or ends inside
 * a grapheme is skipped. The point between `\r` and `\n` still counts as a
 * boundary. Nothing throws and no input is mutated.
 *
 * @example
 * getSubstringAfter({ text: "a-b-c", separator: "-" }) // "b-c"
 * getSubstringAfter({ text: "abc", separator: "-" }) // ""
 * getSubstringAfter({ text: "abc", separator: "-", missing: "whole" }) // "abc"
 * @see {@link getSubstringAfterLast} Returns the text after the last separator.
 * @see {@link getSubstringBefore} Returns the text before the first separator.
 * @see {@link splitOnce} Splits on the first or last separator.
 * @see {@link getSubstringBetween} Returns the text between two markers.
 */
export function getSubstringAfter({
    text,
    separator,
    missing = "empty",
}: GetSubstringAfterArgumentsType): string {
    const index = findWholeGraphemeMatch({
        haystack: text,
        search: separator,
        isBoundary: createBoundaryTest(text),
    });
    const fallback = missing === "whole" ? text : "";

    return index === -1 ? fallback : text.slice(index + separator.length);
}
