import { toFinite } from "../utils/number.util.js";

/**
 * Returns the smallest power of two that is at least a number.
 *
 * A number above 0 and up to 1 gives `1`. A number that is not above 0, not
 * finite or above `2 ** 1023`, the largest power of two a number holds, gives
 * `undefined`.
 *
 * @example
 * getNextPowerOfTwo(1000) // 1024
 * getNextPowerOfTwo(8) // 8
 * @see {@link isPowerOfTwo} Tests for one.
 */
export function getNextPowerOfTwo(value: number): number | undefined {
    if (!(value > 0)) return undefined;

    let power = 1;
    while (power < value) power *= 2;

    return toFinite(power);
}
