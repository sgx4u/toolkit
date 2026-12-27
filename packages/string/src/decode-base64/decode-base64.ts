import { decodeBase64Bytes, decodeUtf8 } from "../utils/encoding.util.js";

/**
 * Decodes standard Base64 to text.
 *
 * Spaces, tabs and line breaks are skipped, so wrapped text is read.
 * Padding may be omitted. A bad alphabet, bad padding, or a result that
 * is not UTF-8 gives `undefined`. Nothing throws and no input is mutated.
 *
 * @example
 * decodeBase64("aGk=") // "hi"
 * decodeBase64("aG\nk") // "hi"
 * decodeBase64("@@@") // undefined
 * @see {@link decodeBase64ToBytes} Reads bytes that are not text.
 * @see {@link encodeBase64} Writes standard Base64.
 * @see {@link decodeBase64Url} Decodes the URL-safe alphabet.
 * @see {@link decodeHex} Decodes hexadecimal.
 */
export function decodeBase64(text: string): string | undefined {
    const bytes = decodeBase64Bytes({ text, urlSafe: false });
    if (bytes === undefined) return undefined;

    return decodeUtf8(bytes);
}
