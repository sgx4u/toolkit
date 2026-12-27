/**
 * Unicode White_Space, including a non-breaking space. U+FEFF is not
 * included.
 */
const unicodeWhitespaceExpression = /^\p{White_Space}*$/u;

/**
 * Reports whether text is empty or contains only Unicode whitespace.
 *
 * The test is `\p{White_Space}`, so a non-breaking space counts and a
 * byte-order mark does not. Nothing throws and no input is mutated.
 *
 * @example
 * isBlank("") // true
 * isBlank(" \n\t") // true
 * isBlank("\u00A0") // true
 * isBlank("\uFEFF") // false
 * isBlank("a") // false
 * @see {@link collapseWhitespace} Collapses whitespace runs to one space.
 */
export function isBlank(text: string): boolean {
    return unicodeWhitespaceExpression.test(text);
}
