import { encodeHex } from "@sgx4u/string";

/**
 * Reads one or more bytes as one unsigned big-endian number.
 *
 * @example
 * bytesToBigInt(new Uint8Array([1, 0])) // 256n
 */
export function bytesToBigInt(bytes: Uint8Array): bigint {
    // `BigInt` reads hex text in linear time, unlike adding byte by byte.
    return BigInt(`0x${encodeHex(bytes)}`);
}
