import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import { readLocale } from "../utils/locale.util.js";
import { foldSearchText } from "../utils/search.util.js";
import type { CountOccurrencesArgumentsType } from "./count-occurrences.type.js";

/**
 * Counts how many times `search` occurs in `text`.
 *
 * An empty search returns `0`. `overlap` lets matches share characters. A
 * match that starts or ends inside a grapheme, such as `e` in `e\u0301`, is
 * skipped. The point between `\r` and `\n` still counts as a boundary.
 * `ignoreCase` ignores case only. A malformed `locale` is ignored. Nothing
 * throws and no input is mutated.
 *
 * @example
 * countOccurrences({ text: "aaa", search: "aa" }) // 1
 * countOccurrences({ text: "aaa", search: "aa", overlap: true }) // 2
 * countOccurrences({ text: "aaa", search: "" }) // 0
 * @see {@link indexOfMatch} Returns the first unit index of a search.
 * @see {@link replaceAllOccurrences} Replaces every match of a pattern.
 * @see {@link includes} Reports whether the text contains a search.
 */
export function countOccurrences({
    text,
    search,
    overlap = false,
    ignoreCase = false,
    locale,
}: CountOccurrencesArgumentsType): number {
    const tags = readLocale(locale);
    const haystack = foldSearchText(text, ignoreCase, tags);
    const needle = foldSearchText(search, ignoreCase, tags);
    if (needle.length === 0) return 0;

    let count = 0;
    const step = overlap ? 1 : needle.length;
    const isBoundary = createBoundaryTest(text);
    let index = findWholeGraphemeMatch({
        haystack,
        search: needle,
        isBoundary,
    });
    while (index !== -1) {
        count += 1;
        index = findWholeGraphemeMatch({
            haystack,
            search: needle,
            fromIndex: index + step,
            isBoundary,
        });
    }

    return count;
}
