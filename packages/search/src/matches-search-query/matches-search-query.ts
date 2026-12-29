import { listFieldTexts, toFieldKey } from "../utils/search-field.util.js";
import { isUnspacedWord, listSearchWords } from "../utils/search-words.util.js";
import type { MatchesSearchQueryArgumentsType } from "./matches-search-query.type.js";

/**
 * Whether an item passes a search query, to filter a list with it.
 *
 * Every term that is not excluded must be there, and no excluded one. A term is
 * there when one value holds all its words, whole and in a row, so `help` is in
 * `"help wanted"` and not in `"helpful"`. Case, Latin accents and apostrophes
 * are ignored, full-width letters and digits are ordinary ones, a ligature such
 * as `ﬁ` is its letters, and punctuation is not compared. An apostrophe does
 * not part a word, so `L'art` holds `lart` and not `art`. Soft hyphens and
 * other invisible characters inside a word are skipped, and a zero-width space
 * separates words. In Chinese, Japanese, Thai and other scripts written without
 * spaces, a term may be a part of a word, and a word of another script ends
 * where such a script begins, so `iphone` is in `"新しいiPhoneを買う"`. A term of a
 * field that `fields` does not have is not there. A term with no letter or
 * digit is ignored, and no terms give `true`. Give `parseSearchQuery` the names
 * of `fields`, so that any other word with a colon stays a word. Nothing throws
 * and no input is mutated.
 *
 * @example
 * const terms = parseSearchQuery('crash label:"help wanted" -author:bob');
 * matchesSearchQuery({ terms, text: "Crash on save", fields: { label: ["bug", "help wanted"], author: "ann" } })
 * // true
 * matchesSearchQuery({ terms, text: "Crash on save", fields: { label: "help wanted", author: "Bob" } })
 * // false
 * @see {@link parseSearchQuery} Reads the terms from what was typed.
 * @see {@link searchItems} Ranks a list by a query, with typos.
 * @see {@link getFacets} Filters the list by ticked values and counts them.
 */
export function matchesSearchQuery({
    terms,
    text,
    fields = {},
}: MatchesSearchQueryArgumentsType): boolean {
    const byName = new Map<string, string[]>();
    for (const [name, value] of Object.entries(fields)) {
        const key = toFieldKey(name);
        const lines = listFieldTexts(value).map(joinWords);
        byName.set(key, [...(byName.get(key) ?? []), ...lines]);
    }

    const everywhere = [
        ...listFieldTexts(text).map(joinWords),
        ...[...byName.values()].flat(),
    ];

    return terms.every((term) => {
        const words = listSearchWords(term.text);
        if (words.length === 0) return true;

        const lines =
            term.field === undefined
                ? everywhere
                : (byName.get(toFieldKey(term.field)) ?? []);
        const needle = toNeedle(words);

        return lines.some((line) => line.includes(needle)) !== term.isExcluded;
    });
}

/** The words of `text` with one space between and around them. */
function joinWords(text: string): string {
    return ` ${listSearchWords(text).join(" ")} `;
}

/**
 * The words of a term as they are looked for. A space at an end asks for a
 * word boundary there, which a script written without spaces does not need.
 */
function toNeedle(words: readonly string[]): string {
    const start = isUnspacedWord(words[0]!) ? "" : " ";
    const end = isUnspacedWord(words[words.length - 1]!) ? "" : " ";

    return `${start}${words.join(" ")}${end}`;
}
