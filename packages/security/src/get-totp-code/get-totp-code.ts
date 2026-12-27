import {
    computeOneTimeCode,
    getOneTimePasswordSecretBytes,
} from "../utils/one-time-password.util.js";
import { getTimeStep } from "../utils/time-step.util.js";
import type { GetTotpCodeArgumentsType } from "./get-totp-code.type.js";

/**
 * Gives the time-based one-time code (TOTP, RFC 6238) of a moment.
 *
 * It is the code an authenticator app shows for the same secret, digits,
 * period and algorithm.
 *
 * @throws {RangeError} When the secret is not Base32 or shorter than 10
 * bytes, `now` is invalid, `period` is not a whole number from 1, or `digits`
 * is not 6, 7 or 8.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await getTotpCode({ secret: "A".repeat(32), now: 59_000, digits: 8 }) // "30812658"
 * @see {@link verifyTotpCode} Checks a code a person typed.
 * @see {@link getHotpCode} Gives the counter-based code.
 */
export async function getTotpCode({
    secret,
    now,
    period = 30,
    digits = 6,
    algorithm = "SHA-1",
}: GetTotpCodeArgumentsType): Promise<string> {
    return computeOneTimeCode({
        functionName: "getTotpCode",
        secret: getOneTimePasswordSecretBytes("getTotpCode", secret),
        counter: getTimeStep("getTotpCode", now, period),
        digits,
        algorithm,
    });
}
