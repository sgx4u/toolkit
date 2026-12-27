import { joinAscii, toBytes } from "../utils/encoding.util.js";

const hexDigits = "0123456789abcdef";

/**
 * Encodes text or bytes as lowercase hexadecimal.
 *
 * Text is encoded as UTF-8 first; bytes, in a `Uint8Array` or an
 * `ArrayBuffer`, are written as they are. Each byte becomes two digits.
 * Nothing throws and no input is mutated.
 *
 * @example
 * encodeHex("hi") // "6869"
 * encodeHex(new Uint8Array([0, 255])) // "00ff"
 * encodeHex("") // ""
 * @see {@link decodeHex} Reads hexadecimal as text.
 * @see {@link decodeHexToBytes} Reads hexadecimal as bytes.
 * @see {@link encodeBase64} Encodes as Base64.
 */
export function encodeHex(value: string | Uint8Array | ArrayBuffer): string {
    const bytes = toBytes(value);
    const digits = new Uint8Array(bytes.length * 2);
    for (const [index, byte] of bytes.entries()) {
        digits[index * 2] = hexDigits.charCodeAt(byte >> 4);
        digits[index * 2 + 1] = hexDigits.charCodeAt(byte & 15);
    }

    return joinAscii(digits);
}
