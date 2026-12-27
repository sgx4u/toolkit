/**
 * Tells whether a number is a prime.
 *
 * Numbers below 2, fractions and numbers past the safe integer range give
 * `false`. The largest safe primes take a fraction of a second.
 *
 * @example
 * isPrime(17) // true
 * isPrime(1) // false
 * @see {@link getGreatestCommonDivisor} Finds shared factors.
 */
export function isPrime(value: number): boolean {
    if (!Number.isSafeInteger(value) || value < 2) return false;
    if (value % 2 === 0) return value === 2;
    if (value % 3 === 0) return value === 3;

    for (let factor = 5; factor * factor <= value; factor += 6) {
        if (value % factor === 0 || value % (factor + 2) === 0) return false;
    }

    return true;
}
