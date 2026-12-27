const casedLetterExpression = /\p{Ll}|\p{Lu}|\p{Lt}/u;

/**
 * Reports whether the text is already in upper case and contains a cased
 * letter.
 *
 * Comparison uses the locale-independent rules. An empty string and a
 * string with no cased letter return `false`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * isUpperCase("ABC") // true
 * isUpperCase("abc") // false
 * isUpperCase("123") // false
 * @see {@link isLowerCase} Reports whether the text is already lower case.
 * @see {@link swapCase} Swaps the case of every cased character.
 * @see {@link isCapitalized} Reports whether the first grapheme is upper case.
 * @see {@link isConstantCase} Reports whether the text is already constant case.
 */
export function isUpperCase(text: string): boolean {
    if (text !== text.toUpperCase()) return false;

    return casedLetterExpression.test(text);
}
