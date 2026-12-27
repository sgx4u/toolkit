/**
 * Remembers that two objects are being compared or were, and returns `false` when the pair is
 * already known.
 *
 * @example
 * addPair(new Map(), {}, {});
 * // true
 */
export function addPair(
    pairs: Map<object, Set<object>>,
    first: object,
    second: object,
): boolean {
    const seconds = pairs.get(first);
    if (seconds?.has(second)) return false;

    if (seconds) seconds.add(second);
    else pairs.set(first, new Set([second]));

    return true;
}
