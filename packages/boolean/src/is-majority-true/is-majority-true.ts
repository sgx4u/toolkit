import { countTrue } from "../count-true/count-true.js";

/**
 * Reports whether more items of `values` are `true` than `false`.
 *
 * A tie gives `false`, so exactly half `true` is not a majority. An empty array
 * gives `false`. The input is not mutated.
 *
 * @example
 * isMajorityTrue([true, true, false]) // true
 * isMajorityTrue([true, false, false]) // false
 * isMajorityTrue([true, false]) // false
 * isMajorityTrue([]) // false
 * @see {@link countTrue} Counts the `true` items instead of comparing them with the rest.
 */
export function isMajorityTrue(values: readonly boolean[]): boolean {
    return countTrue(values) * 2 > values.length;
}
