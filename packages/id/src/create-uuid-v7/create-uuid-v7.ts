import { createUuidV7Bytes, formatUuid } from "../utils/uuid.util.js";
import type { CreateUuidV7ArgumentsType } from "./create-uuid-v7.type.js";

/**
 * Creates a version 7 UUID, which starts with its creation time.
 *
 * The first 48 bits are the milliseconds since 1970 and 74 bits are random,
 * as RFC 9562 lays them out. The text is lowercase. UUIDs of different
 * milliseconds sort by their time. UUIDs made within one millisecond sort in
 * random order, not in the order they were made: use
 * {@link createUuidV7Factory} when that order matters. The time can be read
 * back from the id, so do not use it where the creation time must stay
 * unknown. For a database range query, zero random bytes give the lowest id of
 * a time, so `id >= createUuidV7({ now: () => from.getTime(), random:
 * (byteLength) => new Uint8Array(byteLength) })` finds the version 7 UUIDs of
 * `from` and later.
 *
 * @throws {RangeError} When `now` gives a negative time, a time past 48 bits
 * or `NaN`.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createUuidV7({
 *     now: () => 1645557742000,
 *     random: (byteLength) => new Uint8Array(byteLength),
 * }) // "017f22e2-79b0-7000-8000-000000000000"
 * @see {@link createUuidV7Factory} Keeps UUIDs in the order they were made.
 * @see {@link getUuidTimestamp} Reads the time back.
 * @see {@link createUlid} A shorter time-ordered id.
 */
export function createUuidV7({
    now,
    random,
}: CreateUuidV7ArgumentsType = {}): string {
    return formatUuid(
        createUuidV7Bytes({ functionName: "createUuidV7", now, random }),
    );
}
