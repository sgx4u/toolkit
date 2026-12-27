import { startsWithWhole } from "../utils/grapheme-match.util.js";
import type { EnsurePrefixArgumentsType } from "./ensure-prefix.type.js";

/**
 * Returns `text` with `prefix` applied once.
 *
 * A prefix that ends inside a grapheme, such as `e` before `e\u0301`, does
 * not count as already present, so the prefix is added. An empty prefix
 * leaves the text unchanged. The point between `\r` and `\n` still counts as
 * a boundary. Nothing throws and no input is mutated.
 *
 * @example
 * ensurePrefix({ text: "hello", prefix: "x" }) // "xhello"
 * ensurePrefix({ text: "xhello", prefix: "x" }) // "xhello"
 * ensurePrefix({ text: "e\u0301t", prefix: "e" }) // "ee\u0301t"
 * @see {@link ensureSuffix} Adds a suffix when it is missing.
 * @see {@link removePrefix} Removes a prefix when it is present.
 * @see {@link startsWith} Reports whether the text starts with a search.
 */
export function ensurePrefix({
    text,
    prefix,
}: EnsurePrefixArgumentsType): string {
    return startsWithWhole(text, prefix) ? text : prefix + text;
}
