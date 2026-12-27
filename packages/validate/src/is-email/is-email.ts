import { email } from "zod/mini";
import type { ZodMiniEmail } from "zod/mini";

let schema: ZodMiniEmail | undefined;

/**
 * Reports whether text is an email address, by the rules of Zod's `email`.
 *
 * The answer is the one `z.email()` gives, so it agrees with a Zod schema
 * in the same application. The local part is ASCII letters, digits and
 * `_`, `'`, `+`, `-`, with single dots between runs, and it does not end
 * with `'` or a dot. The domain is ASCII labels joined by dots and ends
 * with a label of at least two letters. An international address, a
 * display name, a quoted local part and an IP domain give `false`. Empty
 * text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isEmail("user@example.com") // true
 * isEmail("user.name+tag@example.co.uk") // true
 * isEmail("user@localhost") // false
 * isEmail("user@münchen.de") // false
 * @see {@link isMailtoUri} Checks a `mailto:` URL of addresses.
 * @see {@link isFqdn} Checks a hostname without a local part.
 * @see {@link isUrl} Checks a URL.
 */
export function isEmail(text: string): boolean {
    schema ??= email();

    return schema.safeParse(text).success;
}
