/**
 * Reports whether `text` is an HTTP token: one or more characters from
 * the RFC 9110 token alphabet.
 *
 * @example
 * isHttpToken("text") // true
 * isHttpToken("") // false
 */
export function isHttpToken(text: string): boolean {
    return /^[\w!#$%&'*+.^`|~-]+$/.test(text);
}
