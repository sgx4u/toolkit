import { endsWithWhole } from "../utils/grapheme-match.util.js";
import type { RemoveSuffixArgumentsType } from "./remove-suffix.type.js";

/**
 * Removes `suffix` from the end of `text` when it is present.
 *
 * The suffix is removed once. A suffix that starts inside a grapheme, such as
 * `\u0301` after `e`, does not count. An empty suffix leaves the text
 * unchanged. The point between `\r` and `\n` still counts as a boundary.
 * Nothing throws and no input is mutated.
 *
 * @example
 * removeSuffix({ text: "hellox", suffix: "x" }) // "hello"
 * removeSuffix({ text: "helloxx", suffix: "x" }) // "hellox"
 * removeSuffix({ text: "te\u0301", suffix: "\u0301" }) // "te\u0301"
 * @see {@link removePrefix} Removes a prefix when it is present.
 * @see {@link ensureSuffix} Adds a suffix when it is missing.
 * @see {@link endsWith} Reports whether the text ends with a search.
 */
export function removeSuffix({
    text,
    suffix,
}: RemoveSuffixArgumentsType): string {
    return endsWithWhole(text, suffix)
        ? text.slice(0, text.length - suffix.length)
        : text;
}
