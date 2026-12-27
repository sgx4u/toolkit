import { base32Alphabet } from "../constants/base32.constant.js";
import {
    removeAsciiWhitespace,
    stripTrailingEquals,
} from "../utils/encoding.util.js";

/**
 * Decodes Base32 to bytes, such as an authenticator app secret.
 *
 * The alphabet is that of RFC 4648. Lowercase letters are read, spaces and
 * line breaks are skipped, and padding may be omitted. Another character,
 * an impossible length or bad padding gives `undefined`. Leftover bits are
 * ignored. Nothing throws.
 *
 * @example
 * decodeBase32ToBytes("NBUQ====") // Uint8Array [104, 105]
 * decodeBase32ToBytes("nbu q") // Uint8Array [104, 105]
 * decodeBase32ToBytes("01") // undefined
 * @see {@link encodeBase32} Writes Base32.
 * @see {@link decodeHexToBytes} Reads hexadecimal as bytes.
 */
export function decodeBase32ToBytes(
    text: string,
): Uint8Array<ArrayBuffer> | undefined {
    const compact = removeAsciiWhitespace(text);
    const digits = stripTrailingEquals(compact);
    const padding = compact.length - digits.length;
    const remainder = digits.length % 8;
    if ([1, 3, 6].includes(remainder)) return undefined;
    if (padding > 0 && padding !== (8 - remainder) % 8) return undefined;
    // Checked before upper case, which turns some other letters into A-Z.
    if (!/^[A-Za-z2-7]*$/.test(digits)) return undefined;

    const bytes = new Uint8Array(Math.floor((digits.length * 5) / 8));
    let buffer = 0;
    let bits = 0;
    let position = 0;
    for (const digit of digits.toUpperCase()) {
        buffer = (buffer << 5) | base32Alphabet.indexOf(digit);
        bits += 5;
        if (bits >= 8) {
            bits -= 8;
            bytes[position] = buffer >> bits;
            position += 1;
        }
    }

    return bytes;
}
