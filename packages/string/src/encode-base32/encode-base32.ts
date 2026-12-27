import { base32Alphabet } from "../constants/base32.constant.js";
import { joinAscii, toBytes } from "../utils/encoding.util.js";

/**
 * Encodes text or bytes as Base32, the form of authenticator app secrets.
 *
 * Text is encoded as UTF-8 first; bytes, in a `Uint8Array` or an
 * `ArrayBuffer`, are written as they are. The result follows RFC 4648:
 * uppercase letters and `2` to `7`, with `=` padding to a multiple of 8
 * characters. Nothing throws and no input is mutated.
 *
 * @example
 * encodeBase32("hi") // "NBUQ===="
 * encodeBase32(new Uint8Array([255, 0])) // "74AA===="
 * encodeBase32("") // ""
 * @see {@link decodeBase32ToBytes} Reads Base32 back.
 * @see {@link encodeBase64} Encodes as Base64.
 */
export function encodeBase32(value: string | Uint8Array | ArrayBuffer): string {
    const bytes = toBytes(value);
    const digits = new Uint8Array(Math.ceil((bytes.length * 8) / 5));
    let position = 0;
    let buffer = 0;
    let bits = 0;
    for (const byte of bytes) {
        buffer = (buffer << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            bits -= 5;
            digits[position] = base32Alphabet.charCodeAt((buffer >> bits) & 31);
            position += 1;
        }
    }

    if (bits > 0) {
        digits[position] = base32Alphabet.charCodeAt(
            (buffer << (5 - bits)) & 31,
        );
    }

    return joinAscii(digits).padEnd(Math.ceil(digits.length / 8) * 8, "=");
}
