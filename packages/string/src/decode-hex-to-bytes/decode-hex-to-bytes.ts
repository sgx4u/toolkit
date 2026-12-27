import { decodeHexBytes } from "../utils/encoding.util.js";

/**
 * Decodes hexadecimal text to bytes, such as a hash or a signature.
 *
 * Digits may be uppercase or lowercase. An odd length or any other
 * character, a space or a `0x` prefix included, gives `undefined`. Nothing
 * throws.
 *
 * @example
 * decodeHexToBytes("00ff") // Uint8Array [0, 255]
 * decodeHexToBytes("0x00") // undefined
 * @see {@link encodeHex} Writes bytes as hexadecimal.
 * @see {@link decodeHex} Decodes to text.
 */
export function decodeHexToBytes(
    text: string,
): Uint8Array<ArrayBuffer> | undefined {
    return decodeHexBytes(text);
}
