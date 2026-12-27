/**
 * Returns a number from 0 up to 1 from the system's secure random source.
 *
 * It reads 53 bits from `crypto.getRandomValues`, so it can stand in for
 * `Math.random` in any `random` option.
 *
 * @example
 * getSecureRandom() < 1 // true
 * @see {@link randomInteger} Takes it as `random`.
 */
export function getSecureRandom(): number {
    const [high = 0, low = 0] = crypto.getRandomValues(new Uint32Array(2));

    return ((high >>> 5) * 2 ** 26 + (low >>> 6)) / 2 ** 53;
}
