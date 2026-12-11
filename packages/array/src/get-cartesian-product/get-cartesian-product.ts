import type { GetCartesianProductArgumentsType } from "./get-cartesian-product.type.js";
import {
    readArrayList,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every tuple from the cartesian product of the arrays.
 *
 * The last array varies fastest. An empty list of arrays returns `[]`.
 * If any input array is empty, the result is `[]`. A non-array slot, or a
 * list that is not an array, returns `undefined`. Each tuple is a new array.
 * The inputs are not mutated. The whole result is built at once, so a
 * product of more than 1,000,000 tuples throws instead.
 *
 * @throws {@link RangeError} When the result would have more than 1,000,000 tuples.
 */
export function getCartesianProduct<Item>(
    getCartesianProductArguments: GetCartesianProductArgumentsType<Item>,
): Item[][] | undefined;
export function getCartesianProduct(input: unknown): unknown[][] | undefined;
export function getCartesianProduct(input: unknown): unknown[][] | undefined {
    const getCartesianProductArguments =
        readArgumentRecord<GetCartesianProductArgumentsType<unknown>>(input);
    if (getCartesianProductArguments === undefined) return undefined;

    const arrays = readArrayList(getCartesianProductArguments.arrays);
    if (arrays === undefined) return undefined;

    assertResultCount({
        functionName: "getCartesianProduct",
        name: "arrays",
        received: arrays,
        count: tupleCount(arrays),
        results: "tuples",
    });
    return cartesian(arrays);
}

/**
 * @returns The product of the lengths, `0` when there are no arrays.
 */
function tupleCount(arrays: readonly (readonly unknown[])[]): number {
    if (arrays.length === 0) return 0;

    let count = 1;
    for (const array of arrays) {
        count *= array.length;
    }

    return count;
}

function cartesian(arrays: readonly (readonly unknown[])[]): unknown[][] {
    if (arrays.length === 0) return [];

    for (const array of arrays) {
        if (array.length === 0) return [];
    }

    let tuples: unknown[][] = [[]];
    for (const array of arrays) {
        const next: unknown[][] = [];
        for (const tuple of tuples) {
            for (let index = 0; index < array.length; index += 1) {
                const expanded = tuple.slice();
                expanded.push(array[index] as unknown);
                next.push(expanded);
            }
        }
        tuples = next;
    }

    return tuples;
}
