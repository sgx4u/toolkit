import { isEqualConstantTime } from "../is-equal-constant-time/is-equal-constant-time.js";
import { assertWholeNumber } from "../utils/argument.util.js";
import {
    computeOneTimeCode,
    getOneTimePasswordSecretBytes,
} from "../utils/one-time-password.util.js";
import { getTimeStep } from "../utils/time-step.util.js";
import type { VerifyTotpCodeArgumentsType } from "./verify-totp-code.type.js";

/**
 * Checks a time-based one-time code and says which time step it belongs to.
 *
 * It gives the number of the step, or `undefined` for a code that does not
 * match. A code stays valid for the whole window, so store the step for the
 * account and accept only a later one; then a code cannot be used twice. A
 * code of 6 digits can be guessed, so limit the attempts for each account.
 *
 * @throws {RangeError} When the secret is not Base32 or shorter than 10
 * bytes, `now` is invalid, `period` is not a whole number from 1, `digits` is
 * not 6, 7 or 8, or `window` is not a whole number from 0 to 10.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await verifyTotpCode({ secret: "A".repeat(32), code: "812 658", now: 59_000 }) // 1
 * await verifyTotpCode({ secret: "A".repeat(32), code: "000000", now: 59_000 }) // undefined
 * @see {@link getTotpCode} Gives the code of a moment.
 * @see {@link createRecoveryCodes} Makes codes for a lost device.
 */
export async function verifyTotpCode({
    secret,
    code,
    now,
    period = 30,
    digits = 6,
    algorithm = "SHA-1",
    window = 1,
}: VerifyTotpCodeArgumentsType): Promise<number | undefined> {
    assertWholeNumber({
        functionName: "verifyTotpCode",
        name: "window",
        value: window,
        minimum: 0,
        maximum: 10,
    });
    const key = getOneTimePasswordSecretBytes("verifyTotpCode", secret);
    const current = getTimeStep("verifyTotpCode", now, period);
    // A request may hold no code, or something else in its place.
    const typed = typeof code === "string" ? code.replace(/\s/g, "") : "";

    // Every step is computed, so the time does not show which one matched.
    let matched: number | undefined;
    for (let offset = -window; offset <= window; offset += 1) {
        const step = current + offset;
        if (step < 0) continue;

        const expected = await computeOneTimeCode({
            functionName: "verifyTotpCode",
            secret: key,
            counter: step,
            digits,
            algorithm,
        });
        if (isEqualConstantTime({ value: typed, expected })) matched = step;
    }

    return matched;
}
