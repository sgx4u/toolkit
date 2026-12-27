import { assertWholeNumber, getTimeInMilliseconds } from "./argument.util.js";

/**
 * Gives the RFC 6238 time step of a moment.
 *
 * @throws {RangeError} When `now` is invalid or `period` is not a whole number
 * from 1.
 */
export function getTimeStep(
    functionName: string,
    now: Date | number | undefined,
    period: number,
): number {
    assertWholeNumber({
        functionName,
        name: "period",
        value: period,
        minimum: 1,
        maximum: Number.MAX_SAFE_INTEGER,
    });

    return Math.floor(getTimeInMilliseconds(functionName, now) / 1000 / period);
}
