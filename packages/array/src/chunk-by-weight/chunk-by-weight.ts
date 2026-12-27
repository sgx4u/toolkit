import type { ChunkByWeightArgumentsType } from "./chunk-by-weight.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { assertPositiveInteger, numberError } from "../utils/number.util.js";

/**
 * Splits an array into consecutive groups whose total weight stays within
 * `maximumWeight`.
 *
 * Items keep their order, and a group takes items until the next one would
 * pass `maximumWeight` or `maximumSize`. Use it for a batch request that is
 * limited by bytes and by count. It does not reorder items to fill groups
 * better, so the number of groups is not always the smallest possible. Weights
 * add as floating-point numbers, so weigh in whole units, such as bytes or
 * cents: `0.1` and `0.2` together are just above a limit of `0.3`. An empty
 * array gives `[]`. The input is not mutated, and each group is a new array.
 *
 * @throws {@link RangeError} When `maximumWeight` is not above 0, when `maximumSize` is not a positive integer, or when the weight of an item is negative, `NaN` or above `maximumWeight`.
 * @example
 * chunkByWeight({
 *     array: ["aa", "bbb", "c", "dddd"],
 *     weight: (text) => text.length,
 *     maximumWeight: 5,
 * })
 * // [["aa", "bbb"], ["c", "dddd"]]
 * @see {@link chunk} Splits by the number of items alone.
 * @see {@link distributeItems} Deals items into a fixed number of groups by weight.
 */
export function chunkByWeight<Item>({
    array,
    weight,
    maximumWeight,
    maximumSize,
}: ChunkByWeightArgumentsType<Item>): Item[][] {
    if (!(maximumWeight > 0)) {
        throw numberError(
            {
                functionName: "chunkByWeight",
                name: "maximumWeight",
                value: maximumWeight,
            },
            "a number above 0",
        );
    }
    if (maximumSize !== undefined) {
        assertPositiveInteger({
            functionName: "chunkByWeight",
            name: "maximumSize",
            value: maximumSize,
        });
    }

    const readWeight = resolveIteratee(weight);
    const groups: Item[][] = [];
    let total = 0;

    array.forEach((item, index) => {
        const itemWeight = readWeight(item, index, array);
        if (!(itemWeight >= 0 && itemWeight <= maximumWeight)) {
            throw numberError(
                {
                    functionName: "chunkByWeight",
                    name: `weight of item ${index}`,
                    value: itemWeight,
                },
                `a number from 0 to ${maximumWeight}`,
            );
        }

        const group = groups[groups.length - 1];
        if (
            group === undefined ||
            total + itemWeight > maximumWeight ||
            group.length === maximumSize
        ) {
            groups.push([item]);
            total = itemWeight;
        } else {
            group.push(item);
            total += itemWeight;
        }
    });

    return groups;
}
