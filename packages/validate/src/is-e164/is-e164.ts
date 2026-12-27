import { e164 } from "zod/mini";
import type { ZodMiniE164 } from "zod/mini";

let schema: ZodMiniE164 | undefined;

/**
 * Reports whether text is an E.164 telephone number, by the rules of Zod's
 * `e164`.
 *
 * The answer is the one `z.e164()` gives, so it agrees with a Zod schema in
 * the same application. The text is `+` followed by 7 to 15 digits, and the
 * first digit is not zero. The `+` is required. Spaces and punctuation are
 * rejected. The check is the shape only: it does not look up a country
 * plan. Empty text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isE164("+14155552671") // true
 * isE164("14155552671") // false
 * isE164("+1 415 555 2671") // false
 * isE164("+01234567") // false
 */
export function isE164(text: string): boolean {
    schema ??= e164();

    return schema.safeParse(text).success;
}
