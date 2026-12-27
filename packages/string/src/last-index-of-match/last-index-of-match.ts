import { readLocale } from "../utils/locale.util.js";
import { findMatchIndex } from "../utils/search.util.js";
import type { LastIndexOfMatchArgumentsType } from "./last-index-of-match.type.js";

/**
 * Returns the last unit index of `search`, or `-1` when it is missing.
 *
 * An empty `search` matches at the clamped `fromIndex`. Omit `fromIndex` to
 * search from the end. `NaN` and a negative `fromIndex` are `0`. The
 * comparison does not split a unit. The point between `\r` and `\n` still
 * counts as a boundary. A match that starts at the `\n` of a `\r\n` has the
 * index of that `\r\n`. `ignoreCase` ignores case only. A malformed `locale`
 * is ignored. Nothing throws and no input is mutated.
 *
 * @example
 * lastIndexOfMatch({ text: "ababa", search: "ba" }) // 3
 * lastIndexOfMatch({ text: "ababa", search: "z" }) // -1
 * lastIndexOfMatch({ text: "hello", search: "" }) // 5
 * lastIndexOfMatch({ text: "hello", search: "h", fromIndex: -1 }) // 0
 * @see {@link indexOfMatch} Returns the first unit index of a search.
 * @see {@link includes} Reports whether the text contains a search.
 */
export function lastIndexOfMatch({
    text,
    search,
    fromIndex,
    unit = "grapheme",
    ignoreCase = false,
    locale,
}: LastIndexOfMatchArgumentsType): number {
    return findMatchIndex({
        text,
        search,
        fromIndex,
        unit,
        ignoreCase,
        locale: readLocale(locale),
        last: true,
    });
}
