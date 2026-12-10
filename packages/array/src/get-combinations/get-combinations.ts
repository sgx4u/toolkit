import type { GetCombinationsArgumentsType } from "./get-combinations.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns combinations in lexicographic index order.
 *
 * Each combination is a new array of items taken by increasing index, without
 * regard to order. Duplicate values are kept when they sit at different
 * indexes. The input is not mutated. This does not throw when `size` is
 * large; it builds every combination.
 *
 * `size` of `0` returns `[[]]`. A size greater than the length returns `[]`.
 * A value that is not an arguments object, or whose `array` is not an array,
 * returns `undefined`.
 *
 * @throws {@link TypeError} When `size` is not a number.
 * @throws {@link RangeError} When `size` is not a finite integer greater than or equal to 0.
 */
export function getCombinations<Item>(
    getCombinationsArguments: GetCombinationsArgumentsType<Item>,
): Item[][] | undefined;
export function getCombinations(input: unknown): unknown[][] | undefined;
export function getCombinations(input: unknown): unknown[][] | undefined {
    const getCombinationsArguments =
        readArgumentRecord<GetCombinationsArgumentsType<unknown>>(input);
    if (getCombinationsArguments === undefined) return undefined;

    const array = readArray(getCombinationsArguments.array);
    if (array === undefined) return undefined;

    const size = assertNonNegativeInteger({
        functionName: "getCombinations",
        name: "size",
        value: getCombinationsArguments.size,
    });
    return combinationsOf({ array, size });
}

/**
 * @param size - How many items to choose. Already validated.
 * @returns Combinations in lexicographic index order.
 */
function combinationsOf({
    array,
    size,
}: {
    array: readonly unknown[];
    size: number;
}): unknown[][] {
    if (size === 0) return [[]];
    if (size > array.length) return [];

    const result: unknown[][] = [];
    walkCombinations({ array, size, start: 0, chosen: [], result });
    return result;
}

/**
 * @param chosen - The combination being built. Mutated only as a scratch list.
 */
function walkCombinations({
    array,
    size,
    start,
    chosen,
    result,
}: {
    array: readonly unknown[];
    size: number;
    start: number;
    chosen: unknown[];
    result: unknown[][];
}): void {
    if (chosen.length === size) {
        result.push(chosen.slice());
        return;
    }

    // Stop once too few items remain to fill the combination; without this
    // bound the walk visits every subset, not only those of length `size`.
    const lastStart = array.length - (size - chosen.length);
    for (let index = start; index <= lastStart; index += 1) {
        chosen.push(array[index] as unknown);
        walkCombinations({ array, size, start: index + 1, chosen, result });
        chosen.pop();
    }
}
