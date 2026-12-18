import type { GetMinArgumentsType } from "./get-min.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { readArrayArguments } from "../utils/arguments.util.js";

/**
 * Returns the first smallest item of an array.
 *
 * Items are compared with `<`, so numbers, bigints, strings and dates compare
 * by value. With `by`, the items are compared by the number `by` reads, and the
 * result is still the item.
 *
 * When several items tie for the smallest, the first one is returned. The input
 * is not mutated.
 *
 * @returns The smallest item, or `undefined` for an empty array.
 * @decision The result for data that holds `NaN` is not specified, because items are compared with `<`.
 * @example
 * getMin([3, 1, 2]) // 1
 * getMin({ array: [{ n: 3 }, { n: 1 }], by: "n" }) // { n: 1 }
 * getMin([]) // undefined
 * @see {@link getMax} Returns the largest item.
 * @see {@link getExtent} Returns both in one pass.
 */
export function getMin<Item>(array: readonly Item[]): Item | undefined;
export function getMin<Item>(
    getMinArguments: GetMinArgumentsType<Item>,
): Item | undefined;
export function getMin<Item>(
    input: readonly Item[] | GetMinArgumentsType<Item>,
): Item | undefined {
    const { array, by } = readArrayArguments<GetMinArgumentsType<Item>>(input);
    if (array.length === 0) return undefined;

    const read =
        by === undefined
            ? (item: Item): number => item as unknown as number
            : resolveIteratee(by);
    let minimum = array[0] as Item;
    let minimumValue = read(minimum, 0, array);
    for (let index = 1; index < array.length; index += 1) {
        const item = array[index] as Item;
        const value = read(item, index, array);
        if (value < minimumValue) {
            minimum = item;
            minimumValue = value;
        }
    }

    return minimum;
}
