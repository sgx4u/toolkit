/**
 * Reads a count, length or width: `NaN` and a negative number are `0`, a
 * fraction is cut to a whole number, and the result is at most `maximum`.
 *
 * @example
 * toCount(2.9) // 2
 * toCount(-1) // 0
 * toCount(Infinity, 5) // 5
 */
export function toCount(
    value: number,
    maximum: number = Number.MAX_SAFE_INTEGER,
): number {
    if (Number.isNaN(value) || value <= 0) return 0;

    return Math.min(Math.trunc(value), maximum);
}
