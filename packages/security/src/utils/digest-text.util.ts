import {
    decodeBase64ToBytes,
    decodeBase64UrlToBytes,
    decodeHexToBytes,
    encodeBase64,
    encodeBase64Url,
    encodeHex,
} from "@sgx4u/string";
import type { DigestEncodingType } from "../types/crypto.type.js";

/** Writes a digest or a signature as text. */
export function encodeDigest(
    bytes: Uint8Array,
    encoding: DigestEncodingType,
): string {
    if (encoding === "base64") return encodeBase64(bytes);
    if (encoding === "base64url") return encodeBase64Url(bytes);

    return encodeHex(bytes);
}

/** Reads a digest or a signature, or gives `undefined` for other text. */
export function decodeDigest(
    text: string,
    encoding: DigestEncodingType,
): Uint8Array | undefined {
    if (encoding === "base64") return decodeBase64ToBytes(text);
    if (encoding === "base64url") return decodeBase64UrlToBytes(text);

    return decodeHexToBytes(text);
}
