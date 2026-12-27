/**
 * The invisible characters that are inside a word, written for a character
 * class: the soft hyphen, the zero-width non-joiner and joiner, the word
 * joiner and the zero-width no-break space. The zero-width space is not one:
 * it separates words.
 */
export const invisibleCharacterClass = "\\u00AD\\u200C\\u200D\\u2060\\uFEFF";

/**
 * One invisible character that no comparison reads. A joiner between two
 * emoji makes one picture of them, so it is not one.
 */
const invisible =
    "(?:[\\u00AD\\u200C\\u2060\\uFEFF]|\\u200D(?!\\p{Extended_Pictographic})|\\u200D(?<!\\p{Extended_Pictographic}[\\uFE0F\\p{Emoji_Modifier}]?\\u200D))";

// Marked pure, so that a bundle that compares no text drops them.
const everyInvisibleExpression = /* @__PURE__ */ new RegExp(invisible, "gu");

const invisibleAtExpression = /* @__PURE__ */ new RegExp(invisible, "uy");

/**
 * Writes `text` without the invisible characters that text copied from web
 * pages and documents holds, so that a word with one is the same word.
 *
 * @example
 * removeInvisibleCharacters("co\u00ADoperate") // "cooperate"
 */
export function removeInvisibleCharacters(text: string): string {
    return text.replace(everyInvisibleExpression, "");
}

/**
 * Whether the character at `index` of `text` is one that
 * `removeInvisibleCharacters` leaves out, for a caller that keeps places in
 * the text.
 *
 * @example
 * isInvisibleAt("a\u00AD", 1) // true
 */
export function isInvisibleAt(text: string, index: number): boolean {
    invisibleAtExpression.lastIndex = index;

    return invisibleAtExpression.test(text);
}
