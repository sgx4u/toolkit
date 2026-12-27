import { findDivisor } from "../utils/divisor.util.js";

/**
 * Returns the greatest common divisor of a list of integers.
 *
 * Signs are ignored, and a list of zeros gives `0`. An empty list, or an item
 * that is not a safe integer, gives `undefined`. The input is not mutated.
 *
 * @example
 * getGreatestCommonDivisor([12, 18, 24]) // 6
 * @see {@link getLeastCommonMultiple} The smallest shared multiple.
 */
export function getGreatestCommonDivisor(
    values: readonly number[],
): number | undefined {
    if (values.length === 0 || !values.every(Number.isSafeInteger)) {
        return undefined;
    }

    return values.reduce(
        (divisor, value) => findDivisor(divisor, Math.abs(value)),
        0,
    );
}
