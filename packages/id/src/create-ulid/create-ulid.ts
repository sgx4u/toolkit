import { bytesToBigInt } from "../utils/bytes.util.js";
import { readRandomBytes } from "../utils/random.util.js";
import { readTime } from "../utils/time.util.js";
import { formatUlid, maximumUlidTime } from "../utils/ulid.util.js";
import type { CreateUlidArgumentsType } from "./create-ulid.type.js";

/**
 * Creates a ULID: 26 characters that start with the creation time.
 *
 * The first 10 characters are the milliseconds since 1970 and the other 16
 * are 80 random bits, in uppercase Crockford Base32. ULIDs of different
 * milliseconds sort by their time. Within one millisecond the order is
 * random: use {@link createUlidFactory} when it matters.
 *
 * @throws {RangeError} When `now` gives a negative time, a time past 48 bits
 * or `NaN`.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createUlid({
 *     now: () => 1469918176385,
 *     random: (byteLength) => new Uint8Array(byteLength),
 * }) // "01ARYZ6S410000000000000000"
 * @see {@link createUlidFactory} Keeps ULIDs in the order they were made.
 * @see {@link getUlidTimestamp} Reads the time back.
 * @see {@link createUuidV7} The same idea as a UUID.
 */
export function createUlid({
    now,
    random,
}: CreateUlidArgumentsType = {}): string {
    const functionName = "createUlid";
    const time = readTime({
        functionName,
        now,
        minimum: 0,
        maximum: maximumUlidTime,
    });
    const randomness = bytesToBigInt(
        readRandomBytes({ byteLength: 10, functionName, random }),
    );

    return formatUlid({ time, randomness });
}
