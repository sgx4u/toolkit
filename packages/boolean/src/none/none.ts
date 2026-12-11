import { countBooleanValues } from "../utils/count-boolean-values.util.js";

/**
 * Reports whether no entry is `true`, and an empty list is `true`.
 *
 * `nor` returns the same result. `none` is the everyday name. An empty list
 * is `true`. A non-boolean entry returns `undefined`. The array is left
 * unchanged.
 *
 * @throws {@link TypeError} When `values` is not an array.
 * @example
 * none([false, false]); // true
 */
export function none(values: readonly unknown[]): boolean | undefined {
    const counts = countBooleanValues({ values, functionName: "none" });
    if (counts === undefined) return undefined;

    return counts.trueCount === 0;
}
