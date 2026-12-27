/**
 * Reads a count: `NaN` and a negative number are `0`, a fraction is cut to a
 * whole number, and `Infinity` stays.
 *
 * @example
 * toCount(2.9) // 2
 * toCount(-1) // 0
 */
export function toCount(value: number): number {
    return value > 0 ? Math.trunc(value) : 0;
}
