import { endsWithWhole } from "../utils/grapheme-match.util.js";
import type { EnsureSuffixArgumentsType } from "./ensure-suffix.type.js";

/**
 * Returns `text` with `suffix` applied once.
 *
 * A suffix that starts inside a grapheme, such as `\u0301` after `e`, does
 * not count as already present, so the suffix is added. An empty suffix
 * leaves the text unchanged. The point between `\r` and `\n` still counts as
 * a boundary. Nothing throws and no input is mutated.
 *
 * @example
 * ensureSuffix({ text: "hello", suffix: "x" }) // "hellox"
 * ensureSuffix({ text: "hellox", suffix: "x" }) // "hellox"
 * ensureSuffix({ text: "te\u0301", suffix: "\u0301" }) // "te\u0301\u0301"
 * @see {@link ensurePrefix} Adds a prefix when it is missing.
 * @see {@link removeSuffix} Removes a suffix when it is present.
 * @see {@link endsWith} Reports whether the text ends with a search.
 */
export function ensureSuffix({
    text,
    suffix,
}: EnsureSuffixArgumentsType): string {
    return endsWithWhole(text, suffix) ? text : text + suffix;
}
