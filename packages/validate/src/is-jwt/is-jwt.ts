import { jwt } from "zod/mini";
import type { ZodMiniJWT } from "zod/mini";

let schema: ZodMiniJWT | undefined;

/**
 * Reports whether text has the shape of a JSON Web Token, by the rules of
 * Zod's `jwt`.
 *
 * The answer is the one `z.jwt()` gives, so it agrees with a Zod schema in
 * the same application. The text is three parts separated by dots. The
 * first part decodes from Base64 to a JSON object that names an `alg`, and
 * whose `typ`, when present, is `JWT`. The payload and the signature are
 * not read, so either may be empty, and the signature is not verified.
 * Empty text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isJwt("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln") // true
 * isJwt("eyJhbGciOiJub25lIn0.e30.") // true
 * isJwt("a.b.c") // false
 * @see {@link isBase64} Checks Base64 text, including the URL-safe alphabet.
 */
export function isJwt(text: string): boolean {
    schema ??= jwt();

    return schema.safeParse(text).success;
}
