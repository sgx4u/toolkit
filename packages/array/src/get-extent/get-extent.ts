import type { ExtentType, GetExtentArgumentsType } from "./get-extent.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Returns the first smallest and the first largest item of an array.
 *
 * Items are compared with `<` and `>`, so numbers, bigints, strings and dates
 * compare by value. With `by`, the items are compared by the number `by` reads,
 * and the result is still the items. When several items tie, the first one is
 * kept for `min` and for `max`. A one-item array gives that item as both. A
 * bare array is the same as `{ array }`. The input is not mutated.
 *
 * @returns `{ min, max }`, or `undefined` for an empty array.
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
    const { array, by } =
        readArrayArguments<GetExtentArgumentsType<Item>>(input);
    if (array.length === 0) return undefined;

    const read =
        by === undefined
            ? (item: Item): number => item as unknown as number
            : resolveIteratee(by);
    let min = array[0] as Item;
    let max = min;
    let minValue = read(min, 0, array);
    let maxValue = minValue;
    for (let index = 1; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (value < minValue) {
            min = item;
            minValue = value;
        }

        if (value > maxValue) {
            max = item;
            maxValue = value;
        }
    }

    return { min, max };
}
