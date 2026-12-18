import type { GetMaxArgumentsType } from "./get-max.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Returns the first largest item of an array.
 *
 * Items are compared with `>`, so numbers, bigints, strings and dates compare
 * by value. With `by`, the items are compared by the number `by` reads, and the
 * result is still the item.
 *
 * When several items tie for the largest, the first one is returned. The input
 * is not mutated.
 *
 * @returns The largest item, or `undefined` for an empty array.
 * @decision The result for data that holds `NaN` is not specified, because items are compared with `>`.
 * @example
 * getMax([3, 1, 2]) // 3
 * getMax({ array: [{ n: 3 }, { n: 1 }], by: "n" }) // { n: 3 }
 * getMax([]) // undefined
 * @see {@link getMin} Returns the smallest item.
 * @see {@link getExtent} Returns both in one pass.
 */
export function getMax<Item>(array: readonly Item[]): Item | undefined;
export function getMax<Item>(
    getMaxArguments: GetMaxArgumentsType<Item>,
): Item | undefined;
export function getMax<Item>(
    input: readonly Item[] | GetMaxArgumentsType<Item>,
): Item | undefined {
    const { array, by } = readArrayArguments<GetMaxArgumentsType<Item>>(input);
    if (array.length === 0) return undefined;

    const read =
        by === undefined
            ? (item: Item): number => item as unknown as number
            : resolveIteratee(by);
    let maximum = array[0] as Item;
    let maximumValue = read(maximum, 0, array);
    for (let index = 1; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (value > maximumValue) {
            maximum = item;
            maximumValue = value;
        }
    }

    return maximum;
}
