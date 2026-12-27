import { findDivisor } from "../utils/divisor.util.js";

/**
 * Returns the least common multiple of a list of integers.
 *
 * Signs are ignored, and a list that holds 0 gives `0`. An empty list, an item
 * that is not a safe integer, or a result past the safe integer range gives
 * `undefined`. The input is not mutated.
 *
 * @example
 * getLeastCommonMultiple([4, 6, 10]) // 60
 * @see {@link getGreatestCommonDivisor} The largest shared divisor.
 */
export function getLeastCommonMultiple(
    values: readonly number[],
): number | undefined {
    if (values.length === 0 || !values.every(Number.isSafeInteger)) {
        return undefined;
    }
    if (values.includes(0)) return 0;

    let multiple = 1;
    for (const value of values) {
        const size = Math.abs(value);
        multiple = (multiple / findDivisor(multiple, size)) * size;
        if (!Number.isSafeInteger(multiple)) return undefined;
    }

    return multiple;
}
