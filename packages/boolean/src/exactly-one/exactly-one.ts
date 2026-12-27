import { countTrue } from "../count-true/count-true.js";

/**
 * Reports whether exactly one item of `values` is `true`.
 *
 * An empty array gives `false`. Two or more `true` items give `false`, and so
 * does a list with no `true` item. This is the question people usually mean by
 * "xor" for a list of more than two values. The input is not changed.
 *
 * @example
 * exactlyOne([false, true, false]) // true
 * exactlyOne([true, true, false]) // false
 * exactlyOne([]) // false
 * @see {@link countTrue} Returns how many items are `true` instead of checking for one.
 * @see {@link exactlyOnePass} Checks predicates instead of a list of booleans.
 */
export function exactlyOne(values: readonly boolean[]): boolean {
    return countTrue(values) === 1;
}
