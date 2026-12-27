import { plainPunctuationMap } from "../data/plain-punctuation.data.js";

/**
 * Turns typographic punctuation into plain ASCII punctuation.
 *
 * Curly and angle quotes, primes, dashes, the ellipsis, special spaces and
 * common bullets are mapped. Letters, accents and emoji stay as they are.
 * Zero-width and other hidden characters stay, because they are out of
 * scope. The mapping is the table in `plain-punctuation.data.ts`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * normalizePunctuation("“Hello” — she said…") // '"Hello" - she said...'
 * normalizePunctuation("it’s") // "it's"
 * @see {@link applySmartQuotes} Turns ASCII quotes, dashes and dots into typographic punctuation.
 * @see {@link collapseWhitespace} Collapses whitespace runs to one ASCII space.
 * @see {@link removeDiacritics} Removes Latin diacritics and leaves punctuation.
 * @see {@link countSmsSegments} Counts the SMS parts a text is sent as.
 */
export function normalizePunctuation(text: string): string {
    let result = "";
    for (const character of text) {
        result += plainPunctuationMap[character] ?? character;
    }

    return result;
}
