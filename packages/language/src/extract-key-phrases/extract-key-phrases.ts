import { readTextArguments } from "../utils/arguments.util.js";
import { foldText } from "../utils/folding.util.js";
import { singularForm } from "../utils/inflection.util.js";
import {
    readLanguage,
    readLocale,
    toLowerCaseOf,
} from "../utils/locale.util.js";
import { createContentWordReader } from "../utils/stop-words.util.js";
import type {
    ExtractKeyPhrasesArgumentsType,
    KeyPhraseType,
} from "./extract-key-phrases.type.js";

/** One phrase of the text. */
type PhraseType = {
    /** The words as written, with one space for each run of spaces or tabs. */
    text: string;
    /** The form each word is compared in. */
    keys: string[];
};

/**
 * Lists the key phrases of the text, best first.
 *
 * The call takes the text itself or one arguments object. A phrase is a run
 * of words with no stop word, punctuation or line break inside it, such as
 * `machine learning`. A word joined with `-` stays whole. A phrase of numbers
 * only is dropped. Phrases are compared without case, with the Turkish and
 * Azerbaijani `İ`/`i` and `I`/`ı` pairs when `locale` is one of them, with
 * `’` as `'` and a decomposed accent as the composed letter, and in English a
 * singular and a plural count as one.
 *
 * The score follows RAKE (Rapid Automatic Keyword Extraction): each word
 * scores the number of words in the phrases that hold it, divided by how
 * often it appears, and a phrase adds up its words. That sum is multiplied
 * by how often the phrase appears. So long phrases and repeated phrases come
 * first, and ties keep the order of first appearance. A text with no phrase
 * returns `[]`. Nothing throws and no input is mutated.
 *
 * @example
 * extractKeyPhrases("Machine learning is fun. Machine learning!")
 * // [{ phrase: "Machine learning", score: 8 },
 * //  { phrase: "fun", score: 1 }]
 * extractKeyPhrases({ text: "red apples and a red apple", limit: 1 })
 * // [{ phrase: "red apples", score: 8 }]
 * @see {@link extractKeywords} Counts single words.
 */
export function extractKeyPhrases(
    input: string | ExtractKeyPhrasesArgumentsType,
): KeyPhraseType[] {
    const {
        text,
        limit = Infinity,
        locale,
    } = readTextArguments<ExtractKeyPhrasesArgumentsType>(input);
    const phrases = listPhrases(text, locale);

    const frequencies = new Map<string, number>();
    const degrees = new Map<string, number>();
    for (const { keys } of phrases) {
        for (const key of keys) {
            frequencies.set(key, (frequencies.get(key) ?? 0) + 1);
            degrees.set(key, (degrees.get(key) ?? 0) + keys.length);
        }
    }

    const found = new Map<string, KeyPhraseType & { count: number }>();
    for (const { text: phrase, keys } of phrases) {
        const key = keys.join(" ");
        const known = found.get(key);
        if (known !== undefined) {
            known.count += 1;
            continue;
        }
        let score = 0;
        for (const word of keys) {
            score += degrees.get(word)! / frequencies.get(word)!;
        }
        found.set(key, { phrase, score, count: 1 });
    }

    return Array.from(found.values(), ({ phrase, score, count }) => ({
        phrase,
        score: score * count,
    }))
        .sort(compareScores)
        .slice(0, Math.max(0, limit));
}

/**
 * Orders a larger score first. Sums of fractions that are equal can differ in
 * their last digit, so scores that close are a tie.
 */
function compareScores(left: KeyPhraseType, right: KeyPhraseType): number {
    const difference = right.score - left.score;

    return Math.abs(difference) < 1e-9 ? 0 : difference;
}

/** Splits the text into phrases, in order. */
function listPhrases(
    text: string,
    locale: ExtractKeyPhrasesArgumentsType["locale"],
): PhraseType[] {
    const language = readLanguage(locale);
    const readContentWord = createContentWordReader(language);
    const segmenter = new Intl.Segmenter(readLocale(locale), {
        granularity: "word",
    });

    const phrases: PhraseType[] = [];
    let words: string[] = [];
    let keys: string[] = [];
    let joint = "";
    /** Ends the phrase being read. */
    const endPhrase = (): void => {
        const phrase = words.join("");
        if (/\p{L}/u.test(phrase)) phrases.push({ text: phrase, keys });
        words = [];
        keys = [];
    };

    for (const { value, isWord } of listUnits(segmenter.segment(text))) {
        if (!isWord) {
            if (/^[^\S\r\n\u2028\u2029]+$/u.test(value)) joint = " ";
            else endPhrase();
            continue;
        }

        // A hyphen keeps even a stop word, as in `state-of-the-art`.
        const word =
            readContentWord(value) ?? (value.includes("-") ? value : undefined);
        if (word !== value) endPhrase();
        if (word === undefined) continue;
        const lower = toLowerCaseOf(foldText(word), language);
        words.push(words.length === 0 ? word : `${joint}${word}`);
        keys.push(language === "en" ? singularForm(lower) : lower);
        joint = "";
    }
    endPhrase();

    return phrases;
}

/** The segments of the text, with each hyphenated word joined into one. */
function listUnits(
    segments: Iterable<Intl.SegmentData>,
): Array<{ value: string; isWord: boolean }> {
    const units: Array<{ value: string; isWord: boolean }> = [];
    for (const { segment, isWordLike } of segments) {
        const isWord = isWordLike === true;
        const hyphen = units.at(-1);
        const head = units.at(-2);
        if (isWord && hyphen?.value === "-" && head?.isWord === true) {
            units.pop();
            head.value = `${head.value}-${segment}`;
        } else units.push({ value: segment, isWord });
    }

    return units;
}
