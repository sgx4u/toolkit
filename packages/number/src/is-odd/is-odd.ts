/**
 * Tells whether a number is an odd integer.
 *
 * A fraction, `NaN` and infinite numbers give `false`.
 *
 * @example
 * isOdd(-3) // true
 * @see {@link isEven} The other parity.
 */
export function isOdd(value: number): boolean {
    return Math.abs(value % 2) === 1;
}
