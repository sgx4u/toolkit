/**
 * Tells whether a number is an even integer.
 *
 * A fraction, `NaN` and infinite numbers give `false`.
 *
 * @example
 * isEven(4) // true
 * isEven(1.5) // false
 * @see {@link isOdd} The other parity.
 */
export function isEven(value: number): boolean {
    return value % 2 === 0;
}
