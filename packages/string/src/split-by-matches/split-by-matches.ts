import { findLiteralMatches } from "../utils/literal-matches.util.js";
import { readLocale } from "../utils/locale.util.js";
import type {
    SplitByMatchesArgumentsType,
    SplitByMatchesPartType,
} from "./split-by-matches.type.js";

/**
 * Splits `text` into the parts that match `query` and the parts that do not.
 *
 * Each part is `{ text, isMatch }`. Joining every `text` gives the input
 * exactly. The matches are the same literal matches {@link highlightMatches}
 * wraps: a match that starts or ends inside a grapheme is skipped, except
 * that the point between `\r` and `\n` still counts as a boundary. `query`
 * is a text or a list of texts. At one place the longest match wins, and
 * matches never overlap. An empty query gives one unmatched part. An empty
 * text gives `[]`. `ignoreCase` defaults to `true`. A malformed `locale` is
 * ignored. Nothing throws and no input is mutated.
 *
 * @example
 * splitByMatches({ text: "Hello", query: "ell" })
 * // [{ text: "H", isMatch: false }, { text: "ell", isMatch: true }, { text: "o", isMatch: false }]
 * splitByMatches({ text: "cat catalog", query: ["cat", "catalog"] })
 * // [{ text: "cat", isMatch: true }, { text: " ", isMatch: false }, { text: "catalog", isMatch: true }]
 * splitByMatches({ text: "", query: "a" }) // []
 * @see {@link highlightMatches} Wraps the same literal matches.
 * @see {@link splitByRanges} Splits the text at positions that are known.
 * @see {@link replaceMany} Replaces many search texts with the same longest-match rule.
 */
export function splitByMatches({
    text,
    query,
    ignoreCase = true,
    locale,
}: SplitByMatchesArgumentsType): SplitByMatchesPartType[] {
    if (text.length === 0) return [];

    const queries = typeof query === "string" ? [query] : query;
    const matches = findLiteralMatches({
        text,
        queries,
        ignoreCase,
        locale: readLocale(locale),
    });

    const parts: SplitByMatchesPartType[] = [];
    let cursor = 0;
    for (const match of matches) {
        if (match.start > cursor) {
            parts.push({
                text: text.slice(cursor, match.start),
                isMatch: false,
            });
        }

        parts.push({
            text: text.slice(match.start, match.end),
            isMatch: true,
        });
        cursor = match.end;
    }

    if (cursor < text.length) {
        parts.push({ text: text.slice(cursor), isMatch: false });
    }

    return parts;
}
