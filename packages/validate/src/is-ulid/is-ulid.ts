import { ulid } from "zod/mini";
import type { ZodMiniULID } from "zod/mini";

let schema: ZodMiniULID | undefined;

/**
 * Reports whether text is a ULID, by the rules of Zod's `ulid`.
 *
 * The answer is the one `z.ulid()` gives, so it agrees with a Zod schema in
 * the same application. A ULID is 26 Crockford base32 characters: digits
 * and letters without `I`, `L`, `O` and `U`, in either letter case. The
 * first character is at most `7`, because a ULID is 128 bits. Empty text
 * gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isUlid("01ARZ3NDEKTSV4RRFFQ69G5FAV") // true
 * isUlid("7ZZZZZZZZZZZZZZZZZZZZZZZZZ") // true
 * isUlid("01ARZ3NDEKTSV4RRFFQ69G5FAI") // false
 * @see {@link isUuid} Checks a UUID.
 * @see {@link isCuid2} Checks a CUID2.
 * @see {@link isNanoId} Checks a NanoID.
 * @see {@link isKsuid} Checks a KSUID.
 * @see {@link isXid} Checks an XID.
 */
export function isUlid(text: string): boolean {
    schema ??= ulid();

    return schema.safeParse(text).success;
}
