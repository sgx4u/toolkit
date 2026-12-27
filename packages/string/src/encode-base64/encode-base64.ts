import { encodeBase64Bytes, toBytes } from "../utils/encoding.util.js";

/**
 * Encodes text or bytes as standard Base64.
 *
 * Text is encoded as UTF-8 first; bytes, in a `Uint8Array` or an
 * `ArrayBuffer`, are written as they are. The result uses `+` and `/` and
 * includes `=` padding, on one line. Nothing throws and no input is mutated.
 *
 * @example
 * encodeBase64("hi") // "aGk="
 * encodeBase64(new Uint8Array([137, 80])) // "iVA="
 * encodeBase64("") // ""
 * @see {@link decodeBase64} Reads Base64 as text.
 * @see {@link decodeBase64ToBytes} Reads Base64 as bytes.
 * @see {@link encodeBase64Url} Encodes with the URL-safe alphabet.
 * @see {@link encodeHex} Encodes as hexadecimal.
 */
export function encodeBase64(value: string | Uint8Array | ArrayBuffer): string {
    return encodeBase64Bytes({ bytes: toBytes(value), urlSafe: false });
}
