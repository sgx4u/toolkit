import { ones, ordinalOnes } from "../data/number-words.data.js";

/**
 * Turns the word that ends a cardinal into its ordinal.
 *
 * @example
 * toOrdinalWord("one") // "first"
 * toOrdinalWord("forty") // "fortieth"
 * toOrdinalWord("million") // "millionth"
 */
export function toOrdinalWord(word: string): string {
    const index = ones.indexOf(word);
    if (index >= 0) return ordinalOnes[index]!;
    if (word.endsWith("y")) return `${word.slice(0, -1)}ieth`;

    return `${word}th`;
}
