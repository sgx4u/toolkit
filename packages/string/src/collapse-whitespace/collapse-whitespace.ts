/** A run of Unicode whitespace. */
const whitespaceRunExpression = /\p{White_Space}+/gu;

/**
 * Collapses each whitespace run to one ASCII space and trims the ends.
 *
 * Whitespace is `\p{White_Space}`, so a non-breaking space collapses and a
 * byte-order mark stays. Empty text stays empty. Nothing throws and no
 * input is mutated.
 *
 * @example
 * collapseWhitespace("  a   b  ") // "a b"
 * collapseWhitespace("a\u00A0\u00A0b") // "a b"
 * @see {@link isBlank} Reports whether text is empty or only whitespace.
 * @see {@link stripBom} Removes one leading byte-order mark.
 * @see {@link normalizePunctuation} Maps special spaces and other typographic punctuation.
 */
export function collapseWhitespace(text: string): string {
    return text.replace(whitespaceRunExpression, " ").replace(/^ | $/gu, "");
}
