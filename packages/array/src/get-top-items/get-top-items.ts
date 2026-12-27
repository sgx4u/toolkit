import type { GetTopItemsArgumentsType } from "./get-top-items.type.js";
import { replaceFirstHeapEntry } from "../utils/heap.util.js";
import { assertPositiveInteger } from "../utils/number.util.js";
import {
    compareSortKeyValues,
    prepareSortKeys,
    readSortKeyValues,
} from "../utils/sort.util.js";

/**
 * Returns the `count` highest items by one or more keys, best first.
 *
 * The result equals `sortBy` with the same arguments, cut to `count` items,
 * except that `direction` is `"descending"` unless you pass it. Items whose
 * keys all tie keep their input order. The call sorts only the kept items.
 * Each key function is called once per item. An empty array gives `[]`. A
 * `count` at or above the length returns every item in that order. The result
 * is a new array and the input is not mutated. `numeric` and `sensitivity`
 * take precedence over `-u-kn` and `-u-ks` extensions in `locale`.
 *
 * @throws {@link RangeError} When `count` is not a positive integer.
 * @throws {@link RangeError} When at least one key is given and `locale` is not a valid BCP 47 language tag, even for an empty array.
 * @example
 * getTopItems({ array: [4, 1, 3, 2], keys: [(n) => n], count: 2 }) // [4, 3]
 * getTopItems({ array: [{ n: 2 }, { n: 1 }, { n: 3 }], keys: ["n"], count: 2, direction: "ascending" }) // [{ n: 1 }, { n: 2 }]
 * @see {@link sortBy} Sorts a copy of the whole array by the same keys and options.
 * @see {@link getRanks} Returns the rank of each item with the same compare options.
 * @see {@link getMin} Returns only the first smallest item.
 * @see {@link getMax} Returns only the first largest item.
 */
export function getTopItems<Item>({
    array,
    keys,
    count,
    direction = "descending",
    ...options
}: GetTopItemsArgumentsType<Item>): Item[] {
    assertPositiveInteger({
        functionName: "getTopItems",
        name: "count",
        value: count,
    });

    const prepared = prepareSortKeys(keys, { ...options, direction });
    const values = array.map((item, index) =>
        readSortKeyValues(prepared, item, index, array),
    );

    /** Orders two indexes as `sortBy` would, with input order breaking a tie. */
    function compareIndexes(left: number, right: number): number {
        return (
            compareSortKeyValues(
                prepared,
                values[left] as unknown[],
                values[right] as unknown[],
            ) || left - right
        );
    }

    /** The same order from worst to best, so the heap starts with the worst. */
    function compareWorstFirst(left: number, right: number): number {
        return compareIndexes(right, left);
    }

    const indexes = [...array.keys()];
    const kept = indexes.slice(0, count).sort(compareWorstFirst);
    for (const index of indexes.slice(count)) {
        if (compareIndexes(index, kept[0] as number) < 0) {
            replaceFirstHeapEntry(kept, index, compareWorstFirst);
        }
    }

    return kept.sort(compareIndexes).map((index) => array[index] as Item);
}
