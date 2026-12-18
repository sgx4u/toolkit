import type { GetUniqueSortedArgumentsType } from "./get-unique-sorted.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { sameValueZero } from "../utils/equality.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";

/**
 * Drops items that match the item just before them in an already sorted array.
 *
 * This is one pass, not a full unique: a repeat that is not next to its twin is
 * kept, and the first item of each run is the one kept. Adjacent items, or
 * their `by` results, are compared with SameValueZero, so `NaN` matches `NaN`
 * and `0` matches `-0`. An empty array gives `[]`. The input is not mutated.
 *
 * @example
 * getUniqueSorted([1, 1, 2, 2, 3]) // [1, 2, 3]
 * getUniqueSorted([1, 2, 1]) // [1, 2, 1]
 * @see {@link getUniqueItems} Removes repeats anywhere in an unsorted array.
 */
export function getUniqueSorted<Item>(array: readonly Item[]): Item[];
export function getUniqueSorted<Item>(
    getUniqueSortedArguments: GetUniqueSortedArgumentsType<Item>,
): Item[];
export function getUniqueSorted<Item>(
    input: readonly Item[] | GetUniqueSortedArgumentsType<Item>,
): Item[] {
    const { array, by } =
        readArrayArguments<GetUniqueSortedArgumentsType<Item>>(input);
    const keys = by === undefined ? array : array.map(resolveIteratee(by));

    return array.filter(
        (_item, index) =>
            index === 0 ||
            !sameValueZero({ left: keys[index - 1], right: keys[index] }),
    );
}
