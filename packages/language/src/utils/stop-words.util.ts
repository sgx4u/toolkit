import { stopWordLists } from "../data/stop-words.data.js";
import type { LocaleType } from "@sgx4u/string";
import { foldText } from "./folding.util.js";
import { readLanguage, readLocale } from "./locale.util.js";

/** The stop words of each language that was asked for. */
const stopWordSets = new Map<string, ReadonlySet<string>>();

/**
 * Words shortened before an apostrophe that the lists do not hold alone, such
 * as the `lorsqu` of `lorsqu'il`.
 */
const shortenedForms: Readonly<Record<string, readonly string[]>> = {
    fr: ["jusqu", "lorsqu", "puisqu", "quelqu", "quoiqu"],
    it: [
        "anch",
        "com",
        "d",
        "gl",
        "m",
        "n",
        "neanch",
        "quand",
        "quant",
        "quell",
        "quest",
        "s",
        "senz",
        "t",
        "tutt",
        "v",
    ],
};

/**
 * The words of `text` that are not stop words of `locale`, in order.
 *
 * Words are split as `countWords` of `@sgx4u/string` splits them.
 * In French and Italian a stop word or a shortened word such as `lorsqu`,
 * joined with an apostrophe, is dropped from the word it stands before.
 * A language without a list keeps every word.
 *
 * @example
 * listContentWords("don't feed the cats", undefined) // ["feed", "cats"]
 * listContentWords("l'eau et le feu", "fr") // ["eau", "feu"]
 */
export function listContentWords(
    text: string,
    locale: LocaleType | undefined,
): string[] {
    const readContentWord = createContentWordReader(readLanguage(locale));
    const words: string[] = [];
    const segmenter = new Intl.Segmenter(readLocale(locale), {
        granularity: "word",
    });
    for (const { segment, isWordLike } of segmenter.segment(text)) {
        if (isWordLike !== true) continue;
        const word = readContentWord(segment);
        if (word !== undefined) words.push(word);
    }

    return words;
}

/**
 * A reader that gives a word of `language` without its joined stop word, or
 * `undefined` when the word is a stop word.
 *
 * @example
 * createContentWordReader("en")("the") // undefined
 * createContentWordReader("fr")("l'eau") // "eau"
 */
export function createContentWordReader(
    language: string,
): (segment: string) => string | undefined {
    const stops = readStopWords(language);
    if (stops === undefined) return (segment) => segment;

    // Set only for a language that joins a word to the next with `'`.
    const shortened = shortenedForms[language];

    return (segment) => {
        const word =
            shortened === undefined
                ? segment
                : dropElision(segment, stops, shortened);

        return stops.has(toListForm(word)) ? undefined : word;
    };
}

/** The stop words of `language`, or `undefined` when it has no list. */
function readStopWords(language: string): ReadonlySet<string> | undefined {
    const known = stopWordSets.get(language);
    if (known !== undefined) return known;

    // Both written forms of Norwegian share one list.
    const isNorwegian = language === "nb" || language === "nn";
    const list = stopWordLists[isNorwegian ? "no" : language];
    if (list === undefined) return undefined;

    const words = new Set(list.split(" ").map(toListForm));
    stopWordSets.set(language, words);

    return words;
}

/** Drops a word that an apostrophe joins to `word`, as in `l'eau`. */
function dropElision(
    word: string,
    stops: ReadonlySet<string>,
    shortened: readonly string[],
): string {
    // The place in the word as written, which the folded form can shorten.
    const end = word.search(/['’]/u);
    if (end === -1 || stops.has(toListForm(word))) return word;

    const start = toListForm(word.slice(0, end));

    return stops.has(start) || shortened.includes(start)
        ? word.slice(end + 1)
        : word;
}

/**
 * The form a word has in the lists: folded, in lower case and with `е` for
 * `ё`, which Russian writes either way.
 */
function toListForm(word: string): string {
    return foldText(word).toLowerCase().replaceAll("ё", "е");
}
