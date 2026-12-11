import type { GetSortedInsertIndexArgumentsType } from "./get-sorted-insert-index.type.js";
import { bisectLeft, readSortedSearch } from "../utils/sorted-search.util.js";

/**
 * Returns the lowest index at which `value` can be inserted.
 *
 * The array is assumed sorted
 * in the order `direction`, `nulls`, and `sensitivity` describe, which by default is ascending with nullish keys, `NaN`, and invalid dates last.
 * Equal values land on the leftmost match, which keeps a stable insertion
 * point. A function `by` is called with the item, index `0`, and a
 * one-element array.
 *
 * @returns The index, from `0` through `array.length`, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 tag, or `direction`, `nulls`, or `sensitivity` is not an allowed value.
 */
export function getSortedInsertIndex<Item>(
    getSortedInsertIndexArguments: GetSortedInsertIndexArgumentsType<Item>,
): number | undefined;
export function getSortedInsertIndex(
    getSortedInsertIndexArguments: unknown,
): number | undefined;
export function getSortedInsertIndex(
    getSortedInsertIndexArguments: unknown,
): number | undefined {
    const plan = readSortedSearch<unknown>(
        getSortedInsertIndexArguments,
        "getSortedInsertIndex",
    );
    if (plan === undefined) return undefined;

    return bisectLeft(plan);
}
