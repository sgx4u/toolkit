import type { BinarySearchArgumentsType } from "./binary-search.type.js";
import { bisectLeft, readSortedSearch } from "../utils/sorted-search.util.js";
import { compareSortKeys } from "../utils/sort.util.js";
import { sameValueZero } from "../utils/equality.util.js";

/**
 * Returns the leftmost index of `value` in a sorted array.
 *
 * The search is a bisect-left, then a walk over the keys that sort as
 * equal to `value`'s key until one is SameValueZero to it. A missing value
 * returns `undefined`, including when `array` is not an array. Duplicate
 * matches prefer the leftmost index. The array is assumed sorted
 * in the order `direction`, `nulls`, and `sensitivity` describe, which by default is ascending with nullish keys, `NaN`, and invalid dates last. A function `by` is called with the
 * item, index `0`, and a one-element array.
 *
 * @throws {@link TypeError} When `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 tag, or `direction`, `nulls`, or `sensitivity` is not an allowed value.
 */
export function binarySearch<Item>(
    binarySearchArguments: BinarySearchArgumentsType<Item>,
): number | undefined;
export function binarySearch(
    binarySearchArguments: unknown,
): number | undefined;
export function binarySearch(
    binarySearchArguments: unknown,
): number | undefined {
    const plan = readSortedSearch<unknown>(
        binarySearchArguments,
        "binarySearch",
    );
    if (plan === undefined) return undefined;

    // Keys that sort as equal are not always equal: null, undefined and NaN
    // share one place, and a numeric collator puts "01" beside "1". Walk the
    // run of sort-equal keys and return the first SameValueZero match.
    for (let index = bisectLeft(plan); index < plan.array.length; index += 1) {
        const key = plan.read(plan.array[index] as unknown);
        const comparison = compareSortKeys({
            left: key,
            right: plan.target,
            direction: plan.direction,
            nulls: plan.nulls,
            collator: plan.collator,
        });
        if (comparison !== 0) return undefined;
        if (sameValueZero({ left: key, right: plan.target })) return index;
    }

    return undefined;
}
