import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import type { GetSubstringBeforeLastArgumentsType } from "./get-substring-before-last.type.js";

/**
 * Returns the text before the last `separator`.
 *
 * `missing: "empty"` returns `""` when the separator is absent.
 * `missing: "whole"` returns `text`. A separator that starts or ends inside
 * a grapheme is skipped. The point between `\r` and `\n` still counts as a
 * boundary. Nothing throws and no input is mutated.
 *
 * @example
 * getSubstringBeforeLast({ text: "a-b-c", separator: "-" }) // "a-b"
 * getSubstringBeforeLast({ text: "abc", separator: "-" }) // ""
 * getSubstringBeforeLast({ text: "abc", separator: "-", missing: "whole" }) // "abc"
 * @see {@link getSubstringBefore} Returns the text before the first separator.
 * @see {@link getSubstringAfterLast} Returns the text after the last separator.
 */
export function getSubstringBeforeLast({
    text,
    separator,
    missing = "empty",
}: GetSubstringBeforeLastArgumentsType): string {
    const index = findWholeGraphemeMatch({
        haystack: text,
        search: separator,
        fromIndex: text.length,
        fromEnd: true,
        isBoundary: createBoundaryTest(text),
    });
    const fallback = missing === "whole" ? text : "";

    return index === -1 ? fallback : text.slice(0, index);
}
