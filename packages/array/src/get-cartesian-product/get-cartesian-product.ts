import type {
    CartesianProductRowType,
    GetCartesianProductArgumentsType,
} from "./get-cartesian-product.type.js";
import { readArraysArguments } from "../utils/arguments.util.js";
import {
    assertResultCount,
    maximumResultCount,
} from "../utils/result-limit.util.js";

/**
 * Returns every tuple that takes one item from each array.
 *
 * Lengths `a`, `b` and so on give `a * b * ...` tuples, and the last array
 * varies fastest. An empty list of arrays, or any empty array, gives `[]`. The
 * whole result is built at once. The inputs are not mutated, and each tuple is
 * a new array.
 *
 * @throws {@link RangeError} When the result would hold more than 1,000,000 tuples. It throws before building any.
 * @decision An empty list of arrays gives `[]`, not `[[]]`, because a caller with no arrays expects no tuples.
 * @decision The limit counts the tuples, not the items they hold together.
 * @decision The arguments are the bare list of arrays or the object form `{ arrays }`.
 * @example
 * getCartesianProduct([[1, 2], ["a", "b"]]) // [[1, "a"], [1, "b"], [2, "a"], [2, "b"]]
 * getCartesianProduct({ arrays: [[true, false], [0]] }) // [[true, 0], [false, 0]]
 */
export function getCartesianProduct<
    Arrays extends readonly (readonly unknown[])[] | [],
>(arrays: Arrays): CartesianProductRowType<Arrays>[];
export function getCartesianProduct<
    Arrays extends readonly (readonly unknown[])[] | [],
>(
    getCartesianProductArguments: GetCartesianProductArgumentsType<Arrays>,
): CartesianProductRowType<Arrays>[];
export function getCartesianProduct(
    input:
        | readonly (readonly unknown[])[]
        | GetCartesianProductArgumentsType<readonly (readonly unknown[])[]>,
): unknown[][] {
    const { arrays } =
        readArraysArguments<
            GetCartesianProductArgumentsType<readonly (readonly unknown[])[]>
        >(input);
    if (arrays.length === 0 || arrays.some((array) => array.length === 0)) {
        return [];
    }

    assertResultCount({
        functionName: "getCartesianProduct",
        count: countTuples(arrays),
    });

    // Positions in each array, advanced like an odometer.
    const indexes = arrays.map(() => 0);
    const tuples: unknown[][] = [];
    for (;;) {
        tuples.push(
            indexes.map(
                (index, position) =>
                    (arrays[position] as readonly unknown[])[index],
            ),
        );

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

/**
 * Stops multiplying once the count passes the limit, so a long list never
 * overflows into a wrong small number. No array is empty here.
 */
function countTuples(arrays: readonly (readonly unknown[])[]): number {
    let count = 1;
    for (const array of arrays) {
        count *= array.length;
        if (count > maximumResultCount) break;
    }

    return count;
}
