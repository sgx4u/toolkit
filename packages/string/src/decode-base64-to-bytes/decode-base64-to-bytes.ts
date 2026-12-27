import { decodeBase64Bytes } from "../utils/encoding.util.js";

/**
 * Decodes standard Base64 to bytes, such as a file or a key.
 *
 * Spaces, tabs and line breaks are skipped, and padding may be omitted. A
 * bad alphabet or bad padding gives `undefined`. Remove the `data:` prefix
 * of a data URL first. Nothing throws.
 *
 * @example
 * decodeBase64ToBytes("iVA=") // Uint8Array [137, 80]
 * decodeBase64ToBytes("@@@") // undefined
 * @see {@link encodeBase64} Writes bytes as Base64.
 * @see {@link decodeBase64} Decodes to text.
 * @see {@link decodeBase64UrlToBytes} Reads the URL-safe alphabet.
 */
export function decodeBase64ToBytes(
    text: string,
): Uint8Array<ArrayBuffer> | undefined {
    return decodeBase64Bytes({ text, urlSafe: false });
}
