/**
 * Reports whether every item of `values` is the same boolean, all `true` or all `false`.
 *
 * An empty array gives `true`, and so does an array of one item. The input is
 * not changed. For a list of more than two values this is the question people
 * usually mean by "xnor".
 *
 * @example
 * areEqual([true, true, true]) // true
 * areEqual([false, false]) // true
 * areEqual([true, false, true]) // false
 * areEqual([]) // true
 * @see {@link exactlyOne} Checks that exactly one item is `true`.
 * @see {@link countTrue} Counts the `true` items instead of comparing them.
 */
export function areEqual(values: readonly boolean[]): boolean {
    return values.every((value) => value === values[0]);
}
