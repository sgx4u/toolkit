/**
 * Tells whether a number is 1, 2, 4, 8 and so on.
 *
 * Any other number, fractions included, gives `false`.
 *
 * @example
 * isPowerOfTwo(1024) // true
 * isPowerOfTwo(6) // false
 * @see {@link getNextPowerOfTwo} Rounds up to one.
 */
export function isPowerOfTwo(value: number): boolean {
    let rest = value;
    while (rest > 1 && rest % 2 === 0) rest /= 2;

    return rest === 1;
}
