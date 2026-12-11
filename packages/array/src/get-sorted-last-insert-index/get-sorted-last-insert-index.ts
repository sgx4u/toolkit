import type { GetSortedLastInsertIndexArgumentsType } from "./get-sorted-last-insert-index.type.js";
import { bisectRight, readSortedSearch } from "../utils/sorted-search.util.js";

/**
 * Returns the index after the last item that is less than or equal to `value`.
 *
 * This is the bisect-right point: the first index whose item is strictly
 * greater than `value`. The array is assumed sorted
 * in the order `direction`, `nulls`, and `sensitivity` describe, which by default is ascending with nullish keys, `NaN`, and invalid dates last. A function `by` is called with the item, index `0`,
 * and a one-element array.
 *
 * @returns The index, from `0` through `array.length`, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 tag, or `direction`, `nulls`, or `sensitivity` is not an allowed value.
 */
export function getSortedLastInsertIndex<Item>(
    getSortedLastInsertIndexArguments: GetSortedLastInsertIndexArgumentsType<Item>,
): number | undefined;
export function getSortedLastInsertIndex(
    getSortedLastInsertIndexArguments: unknown,
): number | undefined;
export function getSortedLastInsertIndex(
    getSortedLastInsertIndexArguments: unknown,
): number | undefined {
    const plan = readSortedSearch<unknown>(
        getSortedLastInsertIndexArguments,
        "getSortedLastInsertIndex",
    );
    if (plan === undefined) return undefined;

    return bisectRight(plan);
}
