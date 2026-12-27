import type { GetMaxArgumentsType } from "./get-max.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readItem } from "../utils/sort.util.js";

/**
 * Returns the first largest item of an array.
 *
 * Items are compared with `>`, so numbers, bigints, strings and dates compare
 * by value. With `by`, the items are compared by the value `by` reads, and the
 * result is still the item.
 *
 * When several items tie for the largest, the first one is returned. An item
 * whose value is `null` or `undefined`, such as a missing field, is skipped.
 * The input is not mutated.
 *
 * @returns The largest item, or `undefined` when no item has a value, as in an empty array.
 * @decision The result for data that holds `NaN` is not specified, because items are compared with `>`.
 * @example
 * getMax([3, 1, 2]) // 3
 * getMax({ array: [{ n: 3 }, { n: 1 }], by: "n" }) // { n: 3 }
 * getMax({ array: [{}, { n: 3 }, { n: 1 }], by: "n" }) // { n: 3 }
 * getMax([]) // undefined
 * @see {@link getMin} Returns the smallest item.
 * @see {@link getExtent} Returns both in one pass.
 * @see {@link getTopItems} Returns the first items in `sortBy` order.
 */
export function getMax<Item>(array: readonly Item[]): Item | undefined;
export function getMax<Item>(
    getMaxArguments: GetMaxArgumentsType<Item>,
): Item | undefined;
export function getMax<Item>(
    input: readonly Item[] | GetMaxArgumentsType<Item>,
): Item | undefined {
    const { array, by = readItem } =
        readArrayArguments<GetMaxArgumentsType<Item>>(input);
    const read = resolveIteratee(
        by as IterateeType<Item, number | null | undefined>,
    );
    let maximum: Item | undefined;
    let maximumValue: number | undefined;
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (value === null || value === undefined) continue;

        if (maximumValue === undefined || value > maximumValue) {
            maximum = item;
            maximumValue = value;
        }
    }

    return maximum;
}
