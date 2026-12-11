import type { GetCartesianProductArgumentsType } from "./get-cartesian-product.type.js";
import {
    readArrayList,
    readArraysArguments,
} from "../utils/argument-record.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every tuple from the cartesian product of the arrays.
 *
 * The last array varies fastest. An empty list of arrays returns `[]`.
 * If any input array is empty, the result is `[]`. A non-array slot, or a
 * list that is not an array, returns `undefined`. Each tuple is a new array.
 * The inputs are not mutated. The whole result is built at once, so a
 * product of more than 1,000,000 tuples, or of more than 10,000,000 items
 * across them, throws instead.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 *
 * @throws {@link RangeError} When the result would have more than 1,000,000 tuples, or more than 10,000,000 items across them.
 */
export function getCartesianProduct<Item>(
    arrays: readonly (readonly Item[])[],
): Item[][] | undefined;
export function getCartesianProduct<Item>(
    getCartesianProductArguments: GetCartesianProductArgumentsType<Item>,
): Item[][] | undefined;
export function getCartesianProduct(input: unknown): unknown[][] | undefined;
export function getCartesianProduct(input: unknown): unknown[][] | undefined {
    const getCartesianProductArguments =
        readArraysArguments<GetCartesianProductArgumentsType<unknown>>(input);
    if (getCartesianProductArguments === undefined) return undefined;

    const arrays = readArrayList(getCartesianProductArguments.arrays);
    if (arrays === undefined) return undefined;

    // Returning before the count is multiplied keeps an overflowed count
    // times an empty array's 0 from becoming `NaN`.
    if (arrays.length === 0 || arrays.some((array) => array.length === 0)) {
        return [];
    }

    assertResultCount({
        functionName: "getCartesianProduct",
        name: "arrays",
        received: arrays,
        count: arrays.reduce((count, array) => count * array.length, 1),
        results: "tuples",
        itemsPerResult: arrays.length,
    });
    return cartesian(arrays);
}

/**
 * Walks one index per array like an odometer, so each tuple is built once
 * at its full width and the work stays close to the number of items
 * returned.
 *
 * @param arrays - At least one array, and none empty.
 */
function cartesian(arrays: readonly (readonly unknown[])[]): unknown[][] {
    const indexes = arrays.map(() => 0);
    const tuples: unknown[][] = [];
    for (;;) {
        tuples.push(
            indexes.map(
                (index, position) =>
                    (arrays[position] as readonly unknown[])[index],
            ),
        );

        // Advance the rightmost index that still has room, and reset every
        // index after it to 0.
        let position = arrays.length - 1;
        while (
            position >= 0 &&
            indexes[position] ===
                (arrays[position] as readonly unknown[]).length - 1
        ) {
            indexes[position] = 0;
            position -= 1;
        }
        if (position < 0) return tuples;

        (indexes[position] as number) += 1;
    }
}
