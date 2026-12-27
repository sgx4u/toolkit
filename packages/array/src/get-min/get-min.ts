import type { GetMinArgumentsType } from "./get-min.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readItem } from "../utils/sort.util.js";

/**
 * Returns the first smallest item of an array.
 *
 * Items are compared with `<`, so numbers, bigints, strings and dates compare
 * by value. With `by`, the items are compared by the value `by` reads, and the
 * result is still the item.
 *
 * When several items tie for the smallest, the first one is returned. An item
 * whose value is `null` or `undefined`, such as a missing field, is skipped.
 * The input is not mutated.
 *
 * @returns The smallest item, or `undefined` when no item has a value, as in an empty array.
 * @decision The result for data that holds `NaN` is not specified, because items are compared with `<`.
 * @example
 * getMin([3, 1, 2]) // 1
 * getMin({ array: [{ n: 3 }, { n: 1 }], by: "n" }) // { n: 1 }
 * getMin({ array: [{}, { n: 3 }, { n: 1 }], by: "n" }) // { n: 1 }
 * getMin([]) // undefined
 * @see {@link getMax} Returns the largest item.
 * @see {@link getExtent} Returns both in one pass.
 * @see {@link getTopItems} Returns the first items in `sortBy` order.
 */
export function getMin<Item>(array: readonly Item[]): Item | undefined;
export function getMin<Item>(
    getMinArguments: GetMinArgumentsType<Item>,
): Item | undefined;
export function getMin<Item>(
    input: readonly Item[] | GetMinArgumentsType<Item>,
): Item | undefined {
    const { array, by = readItem } =
        readArrayArguments<GetMinArgumentsType<Item>>(input);
    const read = resolveIteratee(
        by as IterateeType<Item, number | null | undefined>,
    );
    let minimum: Item | undefined;
    let minimumValue: number | undefined;
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (value === null || value === undefined) continue;

        if (minimumValue === undefined || value < minimumValue) {
            minimum = item;
            minimumValue = value;
        }
    }

    return minimum;
}
