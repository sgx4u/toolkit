import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import type { GetSubstringAfterLastArgumentsType } from "./get-substring-after-last.type.js";

/**
 * Returns the text after the last `separator`.
 *
 * `missing: "empty"` returns `""` when the separator is absent.
 * `missing: "whole"` returns `text`. A separator that starts or ends inside
 * a grapheme is skipped. The point between `\r` and `\n` still counts as a
 * boundary. Nothing throws and no input is mutated.
 *
 * @example
 * getSubstringAfterLast({ text: "a-b-c", separator: "-" }) // "c"
 * getSubstringAfterLast({ text: "abc", separator: "-" }) // ""
 * getSubstringAfterLast({ text: "abc", separator: "-", missing: "whole" }) // "abc"
 * @see {@link getSubstringAfter} Returns the text after the first separator.
 * @see {@link getSubstringBeforeLast} Returns the text before the last separator.
 */
export function getSubstringAfterLast({
    text,
    separator,
    missing = "empty",
}: GetSubstringAfterLastArgumentsType): string {
    const index = findWholeGraphemeMatch({
        haystack: text,
        search: separator,
        fromIndex: text.length,
        fromEnd: true,
        isBoundary: createBoundaryTest(text),
    });
    const fallback = missing === "whole" ? text : "";

    return index === -1 ? fallback : text.slice(index + separator.length);
}
