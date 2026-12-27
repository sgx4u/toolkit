const casedLetterExpression = /\p{Ll}|\p{Lu}|\p{Lt}/u;

/**
 * Reports whether the text is already in lower case and contains a cased
 * letter.
 *
 * Comparison uses the locale-independent rules. An empty string and a
 * string with no cased letter return `false`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * isLowerCase("abc") // true
 * isLowerCase("ABC") // false
 * isLowerCase("123") // false
 * @see {@link isUpperCase} Reports whether the text is already upper case.
 * @see {@link swapCase} Swaps the case of every cased character.
 * @see {@link isCapitalized} Reports whether the first grapheme is upper case.
 */
export function isLowerCase(text: string): boolean {
    if (text !== text.toLowerCase()) return false;

    return casedLetterExpression.test(text);
}
