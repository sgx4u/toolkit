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

/**
 * Reads an index into `length` units the way built-in `slice` does: a
 * fraction is cut to a whole number, `NaN` is `0`, a negative index counts
 * from the end, and the result stays between `0` and `length`.
 *
 * @example
 * toIndex(-1, 5) // 4
 * toIndex(9, 5) // 5
 */
export function toIndex(value: number, length: number): number {
    const index = Number.isNaN(value) ? 0 : Math.trunc(value);
    if (index < 0) return Math.max(0, length + index);

    return Math.min(index, length);
}
