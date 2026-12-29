import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import { readLocale } from "../utils/locale.util.js";
import { foldSearchText } from "../utils/search.util.js";
import type { IncludesArgumentsType } from "./includes.type.js";

/**
 * Reports whether `text` contains `search`.
 *
 * A match that starts or ends inside a grapheme, such as `e` in `e\u0301`, is
 * skipped, so a search never splits a character the reader sees. The point
 * between `\r` and `\n` still counts as a boundary. An empty `search`
 * matches. `ignoreCase` ignores case only, so accents still matter. A
 * malformed `locale` is ignored. Nothing throws and no input is mutated.
 *
 * @example
 * includes({ text: "hello", search: "ell" }) // true
 * includes({ text: "hello", search: "ELL", ignoreCase: true }) // true
 * includes({ text: "e\u0301", search: "e" }) // false
 * includes({ text: "hello", search: "x" }) // false
 * @see {@link includesAll} Reports whether every search appears.
 * @see {@link includesAny} Reports whether any search appears.
 * @see {@link indexOfMatch} Returns the first unit index of a search.
 * @see {@link startsWith} Reports whether the text starts with a search.
 * @see {@link highlightMatches} Wraps each match of a query.
 * @see {@link countOccurrences} Counts how many times a search occurs.
 * @see {@link endsWith} Reports whether the text ends with a search.
 * @see {@link lastIndexOfMatch} Returns the last unit index of a search.
 */
export function includes({
    text,
    search,
    ignoreCase = false,
    locale,
}: IncludesArgumentsType): boolean {
    const tags = readLocale(locale);

    return (
        findWholeGraphemeMatch({
            haystack: foldSearchText(text, ignoreCase, tags),
            search: foldSearchText(search, ignoreCase, tags),
            isBoundary: createBoundaryTest(text),
        }) !== -1
    );
}
