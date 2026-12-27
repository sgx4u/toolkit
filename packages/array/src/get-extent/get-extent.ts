import type { ExtentType, GetExtentArgumentsType } from "./get-extent.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readItem } from "../utils/sort.util.js";

/**
 * Returns the first smallest and the first largest item of an array.
 *
 * Items are compared with `<` and `>`, so numbers, bigints, strings and dates
 * compare by value. With `by`, the items are compared by the value `by` reads,
 * and the result is still the items. When several items tie, the first one is
 * kept for `min` and for `max`. A one-item array gives that item as both. An
 * item whose value is `null` or `undefined` is skipped. A bare array is the same
 * as `{ array }`. The input is not mutated.
 *
 * @returns `{ min, max }`, or `undefined` when no item has a value, as in an empty array.
 * @decision Items compare with `<` and `>`, so the result for data that holds `NaN` is not specified.
 * @example
 * getExtent([3, 1, 2]) // { min: 1, max: 3 }
 * getExtent({ array: [{ n: 3 }, { n: 1 }], by: "n" }) // { min: { n: 1 }, max: { n: 3 } }
 * getExtent([]) // undefined
 * @see {@link getMin} Returns only the smallest item.
 * @see {@link getMax} Returns only the largest item.
 */
export function getExtent<Item>(
    array: readonly Item[],
): ExtentType<Item> | undefined;
export function getExtent<Item>(
    getExtentArguments: GetExtentArgumentsType<Item>,
): ExtentType<Item> | undefined;
export function getExtent<Item>(
    input: readonly Item[] | GetExtentArgumentsType<Item>,
): ExtentType<Item> | undefined {
    const { array, by = readItem } =
        readArrayArguments<GetExtentArgumentsType<Item>>(input);
    const read = resolveIteratee(
        by as IterateeType<Item, number | null | undefined>,
    );
    let extent: ExtentType<Item> | undefined;
    let minValue = 0;
    let maxValue = 0;
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (value === null || value === undefined) continue;

        if (extent === undefined) {
            extent = { min: item, max: item };
            minValue = value;
            maxValue = value;
        } else if (value < minValue) {
            extent.min = item;
            minValue = value;
        } else if (value > maxValue) {
            extent.max = item;
            maxValue = value;
        }
    }

    return extent;
}
