import { emojiKeywordTable } from "../data/emoji-keywords.data.js";
import { toCount } from "../utils/count.util.js";
import { getEmojiCatalog } from "../utils/emoji-catalog.util.js";
import type {
    EmojiMatchType,
    SearchEmojisOptionsType,
} from "./search-emojis.type.js";

/** The texts of one emoji that a query is compared with. */
type SearchEntryType = {
    emoji: string;
    name: string;
    shortcodes: string[];
    version: number;
    nameText: string;
    nameWords: string[];
    /** The CLDR keywords, and the words of the name, which are keywords too. */
    keywords: Set<string>;
    allWords: string[];
};

/** A query in the forms that the texts of an emoji are compared in. */
type SearchQueryType = {
    /** The whole query, with its punctuation. */
    raw: string;
    code: string;
    text: string;
    words: string[];
};

/** A longer query matches no shortcode, name or set of keywords. */
const longestQuery = 200;

let index: SearchEntryType[] | undefined;

/**
 * Finds the emoji that match what a user types, best first.
 *
 * The call takes the query itself or one options object. The query is compared
 * with shortcodes, English names and CLDR keywords, without case or accents. A
 * leading or closing `:` is ignored. The order is: the exact shortcode, the
 * exact name, the exact keyword or a whole word of the name, a shortcode that
 * starts with the query, words of the name, words of the name or a keyword,
 * then a shortcode that contains the query. Matches of one kind keep the order
 * of Unicode. Emoji with a skin tone are left out. An empty query, a query over
 * 200 characters and a query with no match give `[]`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * searchEmojis("red heart")[0]?.emoji // "❤️"
 * searchEmojis({ query: ":smile", limit: 2 }).map((match) => match.emoji)
 * // ["😄", "😀"]
 * @see {@link listEmojis} Lists every emoji.
 */
export function searchEmojis(
    input: string | SearchEmojisOptionsType,
): EmojiMatchType[] {
    const {
        query,
        limit = Number.POSITIVE_INFINITY,
        maximumVersion = Number.POSITIVE_INFINITY,
    } = typeof input === "string" ? { query: input } : input;
    const parsed = parseQuery(query);
    if (parsed === undefined) return [];

    const ranked: { rank: number; entry: SearchEntryType }[] = [];
    for (const entry of getIndex()) {
        if (!(entry.version <= maximumVersion)) continue;
        const rank = rankEntry(entry, parsed);
        if (rank !== undefined) ranked.push({ rank, entry });
    }

    return ranked
        .sort((first, second) => first.rank - second.rank)
        .slice(0, toCount(limit))
        .map(({ entry }) => ({
            emoji: entry.emoji,
            name: entry.name,
            shortcodes: [...entry.shortcodes],
            version: entry.version,
        }));
}

/** Reads a query, or `undefined` when nothing can match it. */
function parseQuery(query: string): SearchQueryType | undefined {
    if (query.length > longestQuery) return undefined;

    const raw = foldText(query.trim());
    const trimmed = raw.replace(/^:|:$/g, "");
    if (trimmed === "") return undefined;

    const words = splitFoldedWords(trimmed);

    return {
        raw,
        code: trimmed.replaceAll(" ", "_"),
        text: words.join(" "),
        words,
    };
}

/** Builds the search texts of every emoji on first use. */
function getIndex(): SearchEntryType[] {
    if (index !== undefined) return index;

    const keywordsByEmoji = new Map(
        emojiKeywordTable
            .split("\n")
            .map((line) => line.split("\t") as [string, string]),
    );

    index = getEmojiCatalog().map(({ emoji, name, shortcodes, version }) => {
        const nameWords = splitFoldedWords(foldText(name));
        const keywords = foldText(keywordsByEmoji.get(emoji) ?? "")
            .split("|")
            .filter((keyword) => keyword !== "");

        return {
            emoji,
            name,
            shortcodes,
            version,
            nameText: nameWords.join(" "),
            nameWords,
            // As written, for `3:30` or `?`, and as words, for `wi fi`.
            keywords: new Set([
                ...nameWords,
                ...keywords,
                ...keywords.map((keyword) =>
                    splitFoldedWords(keyword).join(" "),
                ),
            ]),
            allWords: [...nameWords, ...keywords.flatMap(splitFoldedWords)],
        };
    });

    return index;
}

/** How well `entry` matches, from 0 for the best, or `undefined`. */
function rankEntry(
    entry: SearchEntryType,
    query: SearchQueryType,
): number | undefined {
    const { raw, code, text, words } = query;
    if (entry.shortcodes.includes(code)) return 0;
    if (entry.nameText === text) return 1;
    if (entry.keywords.has(raw)) return 2;
    if (text !== "" && entry.keywords.has(text)) return 2;
    if (entry.shortcodes.some((alias) => alias.startsWith(code))) return 3;
    if (hasWordStarts(entry.nameWords, words)) return 4;
    if (hasWordStarts(entry.allWords, words)) return 5;
    if (entry.shortcodes.some((alias) => alias.includes(code))) return 6;

    return undefined;
}

/** Lowers the case of `text` and drops its accents. */
function foldText(text: string): string {
    return text
        .normalize("NFD")
        .replace(/\p{Mn}/gu, "")
        .toLowerCase();
}

/** Splits folded text into its words. */
function splitFoldedWords(text: string): string[] {
    return text.split(/[^\p{L}\p{N}+]+/u).filter((word) => word !== "");
}

/** Whether every word of the query starts one of `candidates`. */
function hasWordStarts(candidates: string[], words: string[]): boolean {
    return (
        words.length > 0 &&
        words.every((word) =>
            candidates.some((candidate) => candidate.startsWith(word)),
        )
    );
}
