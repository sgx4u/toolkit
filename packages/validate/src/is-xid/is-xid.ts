import { xid } from "zod/mini";
import type { ZodMiniXID } from "zod/mini";

let schema: ZodMiniXID | undefined;

/**
 * Reports whether text is an XID, by the rules of Zod's `xid`.
 *
 * The answer is the one `z.xid()` gives, so it agrees with a Zod schema
 * in the same application. An XID is 20 characters. Empty text and any
 * other length give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isXid("9m4e2mr0ui3e8a215n4g") // true
 * isXid("9M4E2MR0UI3E8A215N4G") // true
 * isXid("9m4e2mr0ui3e8a215n4") // false
 * @see {@link isKsuid} Checks a KSUID.
 * @see {@link isUlid} Checks a ULID.
 * @see {@link isUuid} Checks a UUID.
 */
export function isXid(text: string): boolean {
    schema ??= xid();

    return schema.safeParse(text).success;
}
