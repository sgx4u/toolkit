/**
 * Reads a count of lines: `NaN` and a negative number are `0`, and a fraction
 * is cut to a whole number.
 *
 * @example
 * toCount(2.9) // 2
 * toCount(-1) // 0
 */
export function toCount(value: number): number {
    return Math.max(0, Math.trunc(value)) || 0;
}
