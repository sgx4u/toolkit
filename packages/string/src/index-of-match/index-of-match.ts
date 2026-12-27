import { readLocale } from "../utils/locale.util.js";
import { findMatchIndex } from "../utils/search.util.js";
import type { IndexOfMatchArgumentsType } from "./index-of-match.type.js";

/**
 * Returns the unit index of the first `search`, or `-1` when it is missing.
 *
 * An empty `search` matches at the clamped `fromIndex` and is not treated as
 * missing. `NaN` and a negative `fromIndex` are `0`. The comparison does not
 * split a unit. The point between `\r` and `\n` still counts as a boundary. A
 * match that starts at the `\n` of a `\r\n` has the index of that `\r\n`.
 * `ignoreCase` ignores case only, so accents still matter. A malformed
 * `locale` is ignored. Nothing throws and no input is mutated.
 *
 * @example
 * indexOfMatch({ text: "hello", search: "ll" }) // 2
 * indexOfMatch({ text: "hello", search: "x" }) // -1
 * indexOfMatch({ text: "hello", search: "LL", ignoreCase: true }) // 2
 * indexOfMatch({ text: "a👨‍👩‍👧‍👦b", search: "👨‍👩‍👧‍👦" }) // 1
 * @see {@link lastIndexOfMatch} Returns the last unit index of a search.
 * @see {@link includes} Reports whether the text contains a search.
 * @see {@link countOccurrences} Counts how many times a search occurs.
 */
export function indexOfMatch({
    text,
    search,
    fromIndex,
    unit = "grapheme",
    ignoreCase = false,
    locale,
}: IndexOfMatchArgumentsType): number {
    return findMatchIndex({
        text,
        search,
        fromIndex,
        unit,
        ignoreCase,
        locale: readLocale(locale),
        last: false,
    });
}
