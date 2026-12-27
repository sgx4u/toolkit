import { encodeBase62 } from "../encode-base62/encode-base62.js";
import { readUuidBytes } from "../utils/uuid.util.js";

/**
 * Writes a UUID as 22 Base62 characters, for a shorter address.
 *
 * The short form always has 22 characters and keeps the order of the UUIDs, so
 * version 7 ids still sort by time. That order is by character code, as `<` and
 * `sort()` compare: a database column needs a binary collation for it, such as
 * `"C"` in PostgreSQL. Any UUID in the 8-4-4-4-12 form is taken, in either
 * letter case. Other text gives `undefined`.
 *
 * @example
 * shortenUuid("017f22e2-79b0-7cc3-98c4-dc0c0c07398f") // "02p5oQZoHTv0zeY5yG21K3"
 * shortenUuid("017f22e2") // undefined
 * @see {@link expandUuid} Turns it back.
 */
export function shortenUuid(text: string): string | undefined {
    const bytes = readUuidBytes(text);

    return bytes === undefined ? undefined : encodeBase62(bytes);
}
