import { countSentences, countWords } from "@sgx4u/string";
import { countSyllables } from "../count-syllables/count-syllables.js";
import type { ReadabilityScoreType } from "./get-readability-score.type.js";

/**
 * Returns the Flesch reading ease and the Flesch-Kincaid grade of English
 * text.
 *
 * Words and sentences are counted as `countWords` and `countSentences` of
 * `@sgx4u/string` count them. Syllables are counted as
 * `countSyllables` counts them. A word with no letter, such as `2024`,
 * `1,000,000` or `3.14`, is left out of the word count: Flesch counts a figure
 * as a word of one syllable, but `countSyllables` gives digits none, which
 * would make the text look easier. A sentence of figures alone is still a
 * sentence. Text with no other word, such as empty text, returns both scores
 * as `0`. When there are words but no sentence, one sentence is used. Nothing
 * throws and no input is mutated.
 *
 * @example
 * getReadabilityScore("The cat sat.").fleschReadingEase.toFixed(1) // "119.2"
 * getReadabilityScore("") // { fleschReadingEase: 0, fleschKincaidGrade: 0 }
 * @see {@link countSyllables} Counts the syllables these scores divide.
 */
export function getReadabilityScore(text: string): ReadabilityScoreType {
    const words = countWords(text) - countFigures(text);
    if (words === 0) {
        return { fleschReadingEase: 0, fleschKincaidGrade: 0 };
    }

    const sentences = Math.max(1, countSentences(text));
    const syllables = countSyllables(text);
    const wordsPerSentence = words / sentences;
    const syllablesPerWord = syllables / words;

    return {
        fleschReadingEase:
            206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord,
        fleschKincaidGrade:
            0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59,
    };
}

/** The words of `text` that have no letter, such as `1,000`. */
function countFigures(text: string): number {
    const segmenter = new Intl.Segmenter("en", { granularity: "word" });
    let count = 0;
    for (const { segment, isWordLike } of segmenter.segment(text)) {
        if (isWordLike === true && !/\p{L}/u.test(segment)) count += 1;
    }

    return count;
}
