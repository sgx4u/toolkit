import { startsWithWhole } from "../utils/grapheme-match.util.js";
import type { RemovePrefixArgumentsType } from "./remove-prefix.type.js";

/**
 * Removes `prefix` from the start of `text` when it is present.
 *
 * The prefix is removed once. A prefix that ends inside a grapheme, such as
 * `e` before `e\u0301`, does not count. An empty prefix leaves the text
 * unchanged. The point between `\r` and `\n` still counts as a boundary.
 * Nothing throws and no input is mutated.
 *
 * @example
 * removePrefix({ text: "xhello", prefix: "x" }) // "hello"
 * removePrefix({ text: "xxhello", prefix: "x" }) // "xhello"
 * removePrefix({ text: "e\u0301t", prefix: "e" }) // "e\u0301t"
 * @see {@link removeSuffix} Removes a suffix when it is present.
 * @see {@link ensurePrefix} Adds a prefix when it is missing.
 * @see {@link startsWith} Reports whether the text starts with a search.
 */
export function removePrefix({
    text,
    prefix,
}: RemovePrefixArgumentsType): string {
    return startsWithWhole(text, prefix) ? text.slice(prefix.length) : text;
}
