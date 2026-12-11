import type { InsertSortedArgumentsType } from "./insert-sorted.type.js";
import { copyArray } from "../utils/array.util.js";
import { bisectLeft, readSortedSearch } from "../utils/sorted-search.util.js";

/**
 * Copies `array` and inserts `value` at the bisect-left index.
 *
 * The array is assumed sorted
 * in the order `direction`, `nulls`, and `sensitivity` describe, which by default is ascending with nullish keys, `NaN`, and invalid dates last.
 * Equal values are inserted before the existing matches. The input is not
 * mutated. A function `by` is called with the item, index `0`, and a
 * one-element array.
 *
 * @returns A new array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is not an iteratee, `numeric` is not a boolean, or `locale` has the wrong type.
 * @throws {@link RangeError} When `locale` is not a valid BCP 47 tag, or `direction`, `nulls`, or `sensitivity` is not an allowed value.
 */
export function insertSorted<Item>(
    insertSortedArguments: InsertSortedArgumentsType<Item>,
): Item[] | undefined;
export function insertSorted(
    insertSortedArguments: unknown,
): unknown[] | undefined;
export function insertSorted(
    insertSortedArguments: unknown,
): unknown[] | undefined {
    const plan = readSortedSearch<unknown>(
        insertSortedArguments,
        "insertSorted",
    );
    if (plan === undefined) return undefined;

    const index = bisectLeft(plan);
    const result = copyArray(plan.array);
    result.splice(index, 0, plan.value);
    return result;
}
