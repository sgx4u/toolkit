import { syllableExceptions } from "../data/syllable-exceptions.data.js";
import { normalizeText } from "../utils/folding.util.js";
import {
    estimateSyllables,
    hissingEndExpression,
} from "./estimate-syllables.js";

let exceptions: Map<string, number> | undefined;

/**
 * Counts English syllables in a word or in a text.
 *
 * A word is counted by its spelling, and a list holds the words of the CMU
 * Pronouncing Dictionary whose first pronunciation has another count, without
 * their possessives. A possessive `'s` adds a syllable after a hissing sound,
 * as in `boss's`, which is judged by the spelling of the word before it. A word
 * is a run of the letters `A` to `Z`, with or without accents, and an
 * apostrophe between two letters belongs to it. Digits have no syllables.
 * Empty text returns `0`. Nothing throws and no input is mutated.
 *
 * @example
 * countSyllables("hello") // 2
 * countSyllables("the area was created") // 8
 * countSyllables("") // 0
 * @see {@link getReadabilityScore} Uses this count in the Flesch scores.
 */
export function countSyllables(text: string): number {
    const words = normalizeText(text, "NFD")
        .toLowerCase()
        .replaceAll("’", "'")
        .match(/[a-z][a-z\p{M}]*(?:'[a-z\p{M}]+)*/gu);
    let count = 0;
    for (const word of words ?? []) count += countWordSyllables(word);

    return count;
}

/** Syllables of one lower-case word whose accents are separate marks. */
function countWordSyllables(word: string): number {
    const plain = word.replace(/\p{M}/gu, "");
    const known = readExceptions().get(plain);
    if (known !== undefined) return known;
    if (plain.endsWith("'s")) {
        const base = readExceptions().get(plain.slice(0, -2));
        const isHissing = hissingEndExpression.test(plain.slice(0, -2));
        if (base !== undefined) return base + (isHissing ? 1 : 0);
    }
    if (plain === word) return estimateSyllables(plain);

    // An accented `e` is spoken, also at the end: `résumé` has three. The `u`
    // of `qu` or `gu` before it is silent, as in `piqué`.
    const spoken = word
        .replace(/(?<=[qg])ue(?:\u0300|\u0301|\u0302)/g, "a")
        .replace(/e(?:\u0300|\u0301|\u0302)/g, "a");

    return estimateSyllables(spoken.replace(/\p{M}/gu, ""));
}

/** The exception list, built on the first call. */
function readExceptions(): Map<string, number> {
    if (exceptions !== undefined) return exceptions;

    exceptions = new Map();
    for (const [index, list] of syllableExceptions.entries()) {
        for (const word of list.split(" ")) exceptions.set(word, index + 1);
    }

    return exceptions;
}
