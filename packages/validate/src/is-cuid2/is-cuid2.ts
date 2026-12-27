import { cuid2 } from "zod/mini";
import type { ZodMiniCUID2 } from "zod/mini";

let schema: ZodMiniCUID2 | undefined;

/**
 * Reports whether text is a CUID2, by the rules of Zod's `cuid2`.
 *
 * The answer is the one `z.cuid2()` gives, so it agrees with a Zod schema
 * in the same application. Every character is a lowercase letter or a
 * digit, and there is at least one. The length is not fixed, because a
 * CUID2 can be generated at any length, and a leading digit is accepted.
 * Empty text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isCuid2("tz4a98xxat96iws9zmbrgj3a") // true
 * isCuid2("abc") // true
 * isCuid2("Value") // false
 * @see {@link isCuid} Checks a CUID.
 * @see {@link isUuid} Checks a UUID.
 * @see {@link isNanoId} Checks a NanoID.
 */
export function isCuid2(text: string): boolean {
    schema ??= cuid2();

    return schema.safeParse(text).success;
}
