import { removeDiacritics } from "@sgx4u/string";
import type { LocaleType } from "@sgx4u/string";
import { toCount } from "../utils/count.util.js";
import { removeInvisibleCharacters } from "../utils/invisible-characters.util.js";
import { addScoreParts } from "../utils/score-parts.util.js";
import { foldCase, foldLetterForms } from "../utils/search-words.util.js";
import type {
    RankTextsArgumentsType,
    RankedTextType,
} from "./rank-texts.type.js";

/** Term-frequency saturation of Okapi BM25. */
const k1 = 1.2;

/** Length normalisation of Okapi BM25. */
const b = 0.75;

/**
 * Ranks texts against a query with Okapi BM25.
 *
 * Each result is `{ index, score }`, best first. A tie keeps the earlier text
 * first. Only texts that share a word with the query are returned. Words are
 * split as `countWords` of `@sgx4u/string` splits them and compared without
 * case and, unless `ignoreDiacritics` is `false`, without Latin accents. A
 * curly apostrophe equals a straight one, and full-width letters and digits are
 * ordinary ones. A ligature such as `ﬁ` is its letters. A soft hyphen or
 * another invisible character inside a word is skipped, and a zero-width space
 * separates words. A Latin word written against Thai text can stay joined to
 * it, so `iphone` does not find `ฉันซื้อiPhoneใหม่`, and `crash.log` or
 * `snake_case` is one word, which `crash` does not find. Stop words stay and
 * words are not stemmed, unless `mapWord` drops or changes them. The score uses
 * `k1` 1.2, `b` 0.75 and the non-negative IDF `log(1 + (N - n + 0.5) / (n +
 * 0.5))`. A word the query repeats counts as often as it is there. An empty
 * query, or a query with no word, returns `[]`. `limit` cuts the list after
 * ranking. To fuse this ranking with another, pass both to `fuseRankings`.
 * Nothing throws and no input is mutated.
 *
 * @decision A word is what `countWords` counts, so `crash.log` and `snake_case`
 * are one word each.
 * @example
 * rankTexts({ texts: ["cat dog", "bird", "cat cat"], query: "cat" }).map((match) => match.index)
 * // [2, 0]
 * rankTexts({ texts: ["Tea house", "Café menu"], query: "cafe" }).map((match) => match.index) // [1]
 * rankTexts({ texts: ["cat"], query: "" }) // []
 * // With stemWord of @sgx4u/language, "running" finds "runs".
 * rankTexts({ texts: ["She runs"], query: "running", mapWord: stemWord }).length // 1
 * @see {@link findClosestMatches} Ranks candidates by edit similarity.
 * @see {@link searchItems} Searches objects, with word starts and typos.
 * @see {@link getRankingQuality} Measures a ranking against the right answers.
 */
export function rankTexts({
    texts,
    query,
    limit = Infinity,
    locale,
    ignoreDiacritics = true,
    mapWord,
}: RankTextsArgumentsType): RankedTextType[] {
    const segmenter = createWordSegmenter(locale);
    const readWords = (text: string): string[] => {
        const written = foldLetterForms(removeInvisibleCharacters(text));
        const words = listWords(
            ignoreDiacritics ? removeDiacritics(written) : written,
            segmenter,
        );

        return mapWord === undefined
            ? words
            : words.map((word) => mapWord(word)).filter((word) => word !== "");
    };
    const queryWords = countOccurrences(readWords(query));
    if (queryWords.size === 0) return [];

    const documents = texts.map((text) => {
        const words = readWords(text);

        return {
            length: words.length,
            counts: countOccurrences(
                words.filter((word) => queryWords.has(word)),
            ),
        };
    });
    const averageLength =
        documents.reduce((sum, { length }) => sum + length, 0) /
        documents.length;
    const weights = [...queryWords].map(([word, queryCount]) => {
        const holding = documents.filter(({ counts }) =>
            counts.has(word),
        ).length;
        const rarity = (documents.length - holding + 0.5) / (holding + 0.5);

        return { word, weight: queryCount * Math.log(1 + rarity) };
    });
    const ranked: RankedTextType[] = [];
    for (const [index, { length, counts }] of documents.entries()) {
        if (counts.size === 0) continue;

        const saturation = k1 * (1 - b + b * (length / averageLength));
        const parts = weights.map(({ word, weight }) => {
            const frequency = counts.get(word) ?? 0;

            return (weight * (frequency * (k1 + 1))) / (frequency + saturation);
        });
        ranked.push({ index, score: addScoreParts(parts) });
    }

    // The sort is stable, so equal scores keep the order of the texts.
    ranked.sort((left, right) => right.score - left.score);

    return ranked.slice(0, toCount(limit));
}

/**
 * The word segmenter of `locale`, or of `"en"` for an omitted, empty or
 * malformed one.
 */
function createWordSegmenter(locale: LocaleType = []): Intl.Segmenter {
    const options = { granularity: "word" } as const;
    if (locale.length === 0) return new Intl.Segmenter("en", options);

    try {
        return new Intl.Segmenter(locale as string | string[], options);
    } catch {
        return new Intl.Segmenter("en", options);
    }
}

/** Word-like segments of `text`, folded to lower case. */
function listWords(text: string, segmenter: Intl.Segmenter): string[] {
    const words: string[] = [];
    for (const { segment, isWordLike } of segmenter.segment(text)) {
        if (isWordLike === true) words.push(foldCase(segment));
    }

    return words;
}

/** How often each word occurs. */
function countOccurrences(words: readonly string[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);

    return counts;
}
