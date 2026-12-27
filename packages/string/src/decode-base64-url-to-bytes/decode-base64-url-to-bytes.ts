import { decodeBase64Bytes } from "../utils/encoding.util.js";

/**
 * Decodes URL-safe Base64 to bytes, such as a key or a signature.
 *
 * The alphabet uses `-` and `_`. Spaces, tabs and line breaks are skipped,
 * and padding may be omitted. A bad alphabet or bad padding gives
 * `undefined`. Nothing throws.
 *
 * @example
 * decodeBase64UrlToBytes("-_8") // Uint8Array [251, 255]
 * decodeBase64UrlToBytes("+/8") // undefined
 * @see {@link encodeBase64Url} Writes bytes as URL-safe Base64.
 * @see {@link decodeBase64Url} Decodes to text.
 * @see {@link decodeBase64ToBytes} Reads the standard alphabet.
 */
export function decodeBase64UrlToBytes(
    text: string,
): Uint8Array<ArrayBuffer> | undefined {
    return decodeBase64Bytes({ text, urlSafe: true });
}
