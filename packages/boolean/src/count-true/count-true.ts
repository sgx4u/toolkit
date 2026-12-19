/**
 * Counts the items of `values` that are `true`.
 *
 * An empty array gives `0`. The input is not mutated.
 *
 * @example
 * countTrue([true, false, true]) // 2
 * countTrue([false, false]) // 0
 * countTrue([]) // 0
 * @see {@link exactlyOne} Checks that exactly one item is `true`.
 * @see {@link isMajorityTrue} Checks that more than half of the items are `true`.
 */
export function countTrue(values: readonly boolean[]): number {
    let count = 0;
    for (const value of values) {
        if (value) count += 1;
    }

    return count;
}
