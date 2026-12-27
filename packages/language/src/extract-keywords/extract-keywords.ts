import { readTextArguments } from "../utils/arguments.util.js";
import { foldText } from "../utils/folding.util.js";
import { readLanguage, toLowerCaseOf } from "../utils/locale.util.js";
import { listContentWords } from "../utils/stop-words.util.js";
import type {
    ExtractKeywordsArgumentsType,
    KeywordCountType,
} from "./extract-keywords.type.js";

/**
 * Counts keywords in the text, most frequent first.
 *
 * The call takes the text itself or one arguments object. Words are split
 * as `countWords` of `@sgx4u/string` splits them, and compared
 * without case, with the Turkish and Azerbaijani `İ`/`i` and `I`/`ı` pairs
 * when `locale` is one of them. `’` counts as `'`, and a decomposed accent as
 * the composed letter; a keyword is shown as it first appears. Stop words of
 * `locale` are dropped first. Ties keep the order of first appearance.
 * `limit` cuts the list after that order. An input with no keyword returns
 * `[]`. Nothing throws and no input is mutated.
 *
 * @example
 * extractKeywords("cat hat cat") // [{ keyword: "cat", count: 2 }, { keyword: "hat", count: 1 }]
 * extractKeywords({ text: "cat hat cat", limit: 1 }) // [{ keyword: "cat", count: 2 }]
 * @see {@link removeStopWords} Drops the same stop words and returns text.
 * @see {@link extractKeyPhrases} Lists phrases of one or more words.
 */
export function extractKeywords(
    input: string | ExtractKeywordsArgumentsType,
): KeywordCountType[] {
    const {
        text,
        limit = Infinity,
        locale,
    } = readTextArguments<ExtractKeywordsArgumentsType>(input);
    const language = readLanguage(locale);
    const counts = new Map<string, KeywordCountType>();
    for (const word of listContentWords(text, locale)) {
        const key = toLowerCaseOf(foldText(word), language);
        const known = counts.get(key);
        if (known === undefined) counts.set(key, { keyword: word, count: 1 });
        else known.count += 1;
    }

    return [...counts.values()]
        .sort((left, right) => right.count - left.count)
        .slice(0, Math.max(0, limit));
}
