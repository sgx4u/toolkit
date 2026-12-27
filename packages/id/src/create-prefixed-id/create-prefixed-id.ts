import { encodeBase62 } from "../encode-base62/encode-base62.js";
import { assertIdPrefix } from "../utils/prefix.util.js";
import { createUuidV7Bytes } from "../utils/uuid.util.js";
import type { CreatePrefixedIdArgumentsType } from "./create-prefixed-id.type.js";

/**
 * Creates an id that says what it is for, such as `user_…`.
 *
 * The text is `<prefix>_<body>`, the body a version 7 UUID in 22 Base62
 * characters. So ids with one prefix sort by their creation time, in random
 * order within one millisecond. That order is by character code, as `<` and
 * `sort()` compare: a database column needs a binary collation for it, such as
 * `"C"` in PostgreSQL. `expandUuid` gives the UUID of a body. The call takes
 * the prefix itself or one arguments object.
 *
 * @throws {RangeError} When `prefix` is not letters and digits with single
 * underscores between them, or `now` gives a time a UUID cannot hold.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createPrefixedId({
 *     prefix: "user",
 *     now: () => 1645557742000,
 *     random: (byteLength) => new Uint8Array(byteLength),
 * }) // "user_02p5oQZoHBEqJjm7Aaehea"
 * @see {@link parsePrefixedId} Reads it back.
 */
export function createPrefixedId(
    input: string | CreatePrefixedIdArgumentsType,
): string {
    const { prefix, now, random }: CreatePrefixedIdArgumentsType =
        typeof input === "string" ? { prefix: input } : input;
    assertIdPrefix({ functionName: "createPrefixedId", prefix });
    const bytes = createUuidV7Bytes({
        functionName: "createPrefixedId",
        now,
        random,
    });

    return `${prefix}_${encodeBase62(bytes)}`;
}
