/**
 * Reports whether the text is RFC 4648 Base32.
 *
 * The alphabet is `A-Z` and `2-7`, compared without case. Padding is
 * optional. When padding is present the total length is a multiple of 8
 * and the pad count matches the body. Empty text is the encoding of empty
 * bytes, so it is `true`. Nothing throws and no input is mutated.
 *
 * @example
 * isBase32("MZXW6===") // true
 * isBase32("MZXW6YQ") // true
 * isBase32("018") // false
 * isBase32("") // true
 * @see {@link isBase64} Checks Base64 text.
 * @see {@link isHexadecimal} Checks hexadecimal digits.
 */
export function isBase32(text: string): boolean {
    const parts = /^([A-Z2-7]*)(=*)$/i.exec(text);
    if (parts === null) return false;

    const [, data = "", padding = ""] = parts;
    // The number of characters that whole bytes can leave in the last group.
    if (![0, 2, 4, 5, 7].includes(data.length % 8)) return false;

    return padding === "" || (padding.length <= 6 && text.length % 8 === 0);
}
