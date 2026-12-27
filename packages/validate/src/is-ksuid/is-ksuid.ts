import { ksuid } from "zod/mini";
import type { ZodMiniKSUID } from "zod/mini";

let schema: ZodMiniKSUID | undefined;

/**
 * Reports whether text is a KSUID, by the rules of Zod's `ksuid`.
 *
 * The answer is the one `z.ksuid()` gives, so it agrees with a Zod schema
 * in the same application. A KSUID is 27 base62 characters. Empty text
 * and any other length give `false`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * isKsuid("0ujtsYcgvSTl8PAuAdqWYSMnLOv") // true
 * isKsuid("0ujsswThIGTUYm2K8FjOOfXtY1K") // true
 * isKsuid("0ujtsYcgvSTl8PAuAdqWYSMnLO") // false
 * @see {@link isXid} Checks an XID.
 * @see {@link isUlid} Checks a ULID.
 * @see {@link isUuid} Checks a UUID.
 */
export function isKsuid(text: string): boolean {
    schema ??= ksuid();

    return schema.safeParse(text).success;
}
