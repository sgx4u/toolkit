import { decodeHexToBytes, encodeHex } from "@sgx4u/string";
import { readRandomBytes } from "./random.util.js";
import { readTime } from "./time.util.js";

/** The largest time a version 7 UUID holds, in milliseconds: 2^48 - 1. */
export const maximumUuidTime: number = 281_474_976_710_655;

const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns the 16 bytes of a UUID written as 8-4-4-4-12 hex digits.
 *
 * @example
 * readUuidBytes("not a uuid") // undefined
 */
export function readUuidBytes(
    text: string,
): Uint8Array<ArrayBuffer> | undefined {
    if (!uuidPattern.test(text)) return undefined;

    return decodeHexToBytes(text.replaceAll("-", ""));
}

/**
 * Returns the bytes of a new version 7 UUID.
 *
 * @throws {RangeError} When `now` gives a time a UUID cannot hold, or `random`
 * returns fewer bytes than asked.
 * @throws {Error} When there is no `random` and the runtime has no
 * `crypto.getRandomValues`.
 * @example
 * createUuidV7Bytes({ functionName: "createUuidV7" }).length // 16
 */
export function createUuidV7Bytes({
    functionName,
    now,
    random,
}: {
    functionName: string;
    now?: (() => number) | undefined;
    random?: ((byteLength: number) => Uint8Array) | undefined;
}): Uint8Array<ArrayBuffer> {
    const time = readTime({
        functionName,
        now,
        minimum: 0,
        maximum: maximumUuidTime,
    });
    const bytes = new Uint8Array(16);
    bytes.set(readRandomBytes({ byteLength: 10, functionName, random }), 6);
    setTimeBytes({ bytes, time });
    setUuidVersion({ bytes, version: 7 });

    return bytes;
}

/**
 * Writes 16 bytes as a lowercase UUID.
 *
 * @example
 * formatUuid(new Uint8Array(16)) // "00000000-0000-0000-0000-000000000000"
 */
export function formatUuid(bytes: Uint8Array): string {
    const hex = encodeHex(bytes);

    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Writes the version and the RFC 9562 variant into 16 bytes.
 *
 * @example
 * const bytes = new Uint8Array(16);
 * setUuidVersion({ bytes, version: 7 });
 * bytes[6] // 112
 */
export function setUuidVersion({
    bytes,
    version,
}: {
    bytes: Uint8Array;
    version: number;
}): void {
    bytes[6] = ((bytes[6] as number) & 0x0f) | (version << 4);
    bytes[8] = ((bytes[8] as number) & 0x3f) | 0x80;
}

/**
 * Writes a time into the first six bytes, most significant first.
 *
 * @example
 * const bytes = new Uint8Array(6);
 * setTimeBytes({ bytes, time: 1 });
 * bytes[5] // 1
 */
export function setTimeBytes({
    bytes,
    time,
}: {
    bytes: Uint8Array;
    time: number;
}): void {
    let rest = time;
    for (let index = 5; index >= 0; index -= 1) {
        bytes[index] = rest % 256;
        rest = Math.floor(rest / 256);
    }
}
