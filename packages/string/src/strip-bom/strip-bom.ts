/**
 * Removes one leading U+FEFF byte order mark.
 *
 * A string without that character is returned unchanged. A later BOM stays.
 * Nothing throws and no input is mutated.
 *
 * @example
 * stripBom("\uFEFFhello") // "hello"
 * stripBom("hello") // "hello"
 * @see {@link collapseWhitespace} Collapses whitespace; a BOM is not whitespace.
 */
export function stripBom(text: string): string {
    return text.startsWith("\uFEFF") ? text.slice(1) : text;
}
