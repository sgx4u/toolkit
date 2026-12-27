import { cuid } from "zod/mini";
import type { ZodMiniCUID } from "zod/mini";

let schema: ZodMiniCUID | undefined;

/**
 * Reports whether text is a CUID, by the rules of Zod's `cuid`.
 *
 * The answer is the one `z.cuid()` gives, so it agrees with a Zod schema in
 * the same application. The first character is `c` or `C` and at least six
 * lowercase letters or digits follow. The length is not fixed. Empty text
 * gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isCuid("cjld2cjxh0000qzrmn831i7rn") // true
 * isCuid("cabc123") // true
 * isCuid("xjld2cjxh0000qzrmn831i7rn") // false
 * @see {@link isCuid2} Checks a CUID2, the format that replaces CUID.
 * @see {@link isUuid} Checks a UUID.
 * @see {@link isUlid} Checks a ULID.
 */
export function isCuid(text: string): boolean {
    schema ??= cuid();

    return schema.safeParse(text).success;
}
