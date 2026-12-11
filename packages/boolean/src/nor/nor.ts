import { countBooleanValues } from "../utils/count-boolean-values.util.js";

/**
 * Reports the negation of `any`, and an empty list is `true`.
 *
 * `none` returns the same result. `nor` is the logic-gate name. An empty
 * list is `true`, because `any([])` is `false`. A non-boolean entry returns
 * `undefined`. The array is left unchanged.
 *
 * @throws {@link TypeError} When `values` is not an array.
 * @example
 * nor([false, false]); // true
 */
export function nor(values: readonly unknown[]): boolean | undefined {
    const counts = countBooleanValues({ values, functionName: "nor" });
    if (counts === undefined) return undefined;

    return counts.trueCount === 0;
}
