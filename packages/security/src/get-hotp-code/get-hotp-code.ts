import { assertWholeNumber } from "../utils/argument.util.js";
import {
    computeOneTimeCode,
    getOneTimePasswordSecretBytes,
} from "../utils/one-time-password.util.js";
import type { GetHotpCodeArgumentsType } from "./get-hotp-code.type.js";

/**
 * Gives the counter-based one-time code (HOTP, RFC 4226).
 *
 * The code is text, so leading zeros stay.
 *
 * @throws {RangeError} When the secret is not Base32 or shorter than 10
 * bytes, `counter` is not a whole number from 0, or `digits` is not 6, 7 or 8.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await getHotpCode({ secret: "A".repeat(32), counter: 0 }) // "328482"
 * @see {@link getTotpCode} Gives the time-based code.
 */
export async function getHotpCode({
    secret,
    counter,
    digits = 6,
    algorithm = "SHA-1",
}: GetHotpCodeArgumentsType): Promise<string> {
    assertWholeNumber({
        functionName: "getHotpCode",
        name: "counter",
        value: counter,
        minimum: 0,
        maximum: Number.MAX_SAFE_INTEGER,
    });

    return computeOneTimeCode({
        functionName: "getHotpCode",
        secret: getOneTimePasswordSecretBytes("getHotpCode", secret),
        counter,
        digits,
        algorithm,
    });
}
