import { encodeBase64Bytes, toBytes } from "../utils/encoding.util.js";

/**
 * Encodes text or bytes as URL-safe Base64 without padding.
 *
 * Text is encoded as UTF-8 first; bytes, in a `Uint8Array` or an
 * `ArrayBuffer`, are written as they are. The alphabet uses `-` and `_`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * encodeBase64Url("hi") // "aGk"
 * encodeBase64Url(new Uint8Array([251, 255])) // "-_8"
 * encodeBase64Url("") // ""
 * @see {@link decodeBase64Url} Reads URL-safe Base64 as text.
 * @see {@link decodeBase64UrlToBytes} Reads URL-safe Base64 as bytes.
 * @see {@link encodeBase64} Encodes with the standard alphabet.
 */
export function encodeBase64Url(
    value: string | Uint8Array | ArrayBuffer,
): string {
    return encodeBase64Bytes({ bytes: toBytes(value), urlSafe: true });
}
