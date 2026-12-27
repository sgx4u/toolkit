import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import type { SplitOnceArgumentsType } from "./split-once.type.js";

/**
 * Splits `text` on the first or last `separator`.
 *
 * The separator is not included in either part. A missing separator returns
 * `undefined`. An empty separator also returns `undefined`, because it would
 * match everywhere. A separator that starts or ends inside a grapheme is
 * skipped. The point between `\r` and `\n` still counts as a boundary. The
 * result is a separate pair. Nothing throws and no input is mutated.
 *
 * @example
 * splitOnce({ text: "a-b-c", separator: "-" }) // ["a", "b-c"]
 * splitOnce({ text: "a-b-c", separator: "-", from: "end" }) // ["a-b", "c"]
 * splitOnce({ text: "abc", separator: "-" }) // undefined
 * @see {@link getSubstringBefore} Returns the text before the first separator.
 * @see {@link getSubstringAfter} Returns the text after the first separator.
 */
export function splitOnce({
    text,
    separator,
    from = "start",
}: SplitOnceArgumentsType): [string, string] | undefined {
    if (separator.length === 0) return undefined;

    const index = findWholeGraphemeMatch({
        haystack: text,
        search: separator,
        fromIndex: from === "end" ? text.length : 0,
        fromEnd: from === "end",
        isBoundary: createBoundaryTest(text),
    });
    if (index === -1) return undefined;

    return [text.slice(0, index), text.slice(index + separator.length)];
}
