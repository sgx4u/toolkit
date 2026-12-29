import { base64, base64url } from "zod/mini";
import type { ZodMiniBase64, ZodMiniBase64URL } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsBase64ArgumentsType } from "./is-base64.type.js";

let standardSchema: ZodMiniBase64 | undefined;
let urlSafeSchema: ZodMiniBase64URL | undefined;

/**
 * Reports whether text is Base64, by the rules of Zod's `base64` and
 * `base64url`.
 *
 * The call takes the text itself or one arguments object. The answer is the
 * one `z.base64()` gives, or `z.base64url()` when `urlSafe` is `true`, so
 * it agrees with a Zod schema in the same application. The standard
 * alphabet is `A-Za-z0-9+/` and the text is padded with `=` to a multiple
 * of four characters. The URL-safe alphabet is `A-Za-z0-9-_` and carries
 * no padding. Whitespace is rejected. Empty text is the encoding of empty
 * bytes, so it gives `true`. Nothing throws and no input is mutated.
 *
 * @example
 * isBase64("YQ==") // true
 * isBase64("YQ") // false
 * isBase64({ text: "YQ", urlSafe: true }) // true
 * isBase64("$$$") // false
 * @see {@link isBase32} Checks Base32 text.
 * @see {@link isJwt} Checks a JSON Web Token.
 * @see {@link isDataUri} Checks a data URL, whose payload may be Base64.
 */
export function isBase64(input: string | IsBase64ArgumentsType): boolean {
    const { text, urlSafe = false } =
        readTextArguments<IsBase64ArgumentsType>(input);
    if (urlSafe) {
        urlSafeSchema ??= base64url();

        return urlSafeSchema.safeParse(text).success;
    }

    standardSchema ??= base64();

    return standardSchema.safeParse(text).success;
}
