import { nanoid } from "zod/mini";
import type { ZodMiniNanoID } from "zod/mini";

let schema: ZodMiniNanoID | undefined;

/**
 * Reports whether text is a NanoID, by the rules of Zod's `nanoid`.
 *
 * The answer is the one `z.nanoid()` gives, so it agrees with a Zod schema
 * in the same application. A NanoID is 21 characters from `A-Za-z0-9_-`,
 * which is the default length and alphabet of the NanoID generator. An
 * identifier made with another length or alphabet gives `false`. Empty
 * text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isNanoId("V1StGXR8_Z5jdHi6B-myT") // true
 * isNanoId("A".repeat(21)) // true
 * isNanoId("short") // false
 * @see {@link isUuid} Checks a UUID.
 * @see {@link isUlid} Checks a ULID.
 * @see {@link isCuid2} Checks a CUID2.
 */
export function isNanoId(text: string): boolean {
    schema ??= nanoid();

    return schema.safeParse(text).success;
}
