/**
 * Whether `text` has a line break and every one of its line breaks is `\r\n`.
 *
 * @example
 * hasOnlyCrlfLineEnds("a\r\nb\r\n") // true
 * hasOnlyCrlfLineEnds("a\r\nb\n") // false
 */
export function hasOnlyCrlfLineEnds(text: string): boolean {
    return text.includes("\r\n") && !/(?<!\r)\n/u.test(text);
}
