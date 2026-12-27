import { emoji } from "zod/mini";
import type { ZodMiniEmoji } from "zod/mini";

let schema: ZodMiniEmoji | undefined;

/**
 * Reports whether text is emoji, by the rules of Zod's `emoji`.
 *
 * The answer is the one `z.emoji()` gives, so it agrees with a Zod schema
 * in the same application. A single emoji, a flag, a skin-tone sequence
 * and a ZWJ sequence such as a family all give `true`. Zod also accepts
 * two emoji in a row, such as `😀😀`, and digits or `#` beside an emoji, such
 * as `👍123`. Text of digits and `#` only, ordinary text and empty text give
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isEmoji("😀") // true
 * isEmoji("👨‍👩‍👧‍👦") // true
 * isEmoji("🇺🇸") // true
 * isEmoji("hello") // false
 * @see {@link isAscii} Checks that every code unit is ASCII.
 */
export function isEmoji(text: string): boolean {
    schema ??= emoji();

    return schema.safeParse(text).success;
}
