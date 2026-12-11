import type { GetCombinationsArgumentsType } from "./get-combinations.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns combinations in lexicographic index order.
 *
 * Each combination is a new array of items taken by increasing index, without
 * regard to order. Duplicate values are kept when they sit at different
 * indexes. The input is not mutated. The whole result is built at once,
 * so a call that would build more than 1,000,000 combinations, or more than
 * 10,000,000 items across them, throws instead.
 *
 * `size` of `0` returns `[[]]`. A size greater than the length returns `[]`.
 * A value that is not an arguments object, or whose `array` is not an array,
 * returns `undefined`. An invalid `size` throws before the array is checked.
 *
 * @throws {@link TypeError} When `size` is not a number.
 * @throws {@link RangeError} When `size` is not a finite integer greater than or equal to 0, or when the result would have more than 1,000,000 combinations or more than 10,000,000 items across them.
 */
export function getCombinations<Item>(
    getCombinationsArguments: GetCombinationsArgumentsType<Item>,
): Item[][] | undefined;
export function getCombinations(input: unknown): unknown[][] | undefined;
export function getCombinations(input: unknown): unknown[][] | undefined {
    const getCombinationsArguments =
        readArgumentRecord<GetCombinationsArgumentsType<unknown>>(input);
    if (getCombinationsArguments === undefined) return undefined;

    const size = assertNonNegativeInteger({
        functionName: "getCombinations",
        name: "size",
        value: getCombinationsArguments.size,
    });
    const array = readArray(getCombinationsArguments.array);
    if (array === undefined) return undefined;

    const count = combinationCount({ length: array.length, size });
    if (count === 0) return [];

    assertResultCount({
        functionName: "getCombinations",
        name: "size",
        received: size,
        count,
        results: "combinations",
        itemsPerResult: size,
    });
    return combinationsOf({ array, size });
}

/**
 * Each step is `C(length, chosen + 1)`, which only grows up to the smaller
 * side, so once it passes the result limit it stays past it, `Infinity`
 * included.
 *
 * @returns The number of ways to choose `size` of `length` items.
 */
function combinationCount({
    length,
    size,
}: {
    length: number;
    size: number;
}): number {
    if (size > length) return 0;

    const smallerSide = Math.min(size, length - size);
    let count = 1;
    for (let chosen = 0; chosen < smallerSide; chosen += 1) {
        count = (count * (length - chosen)) / (chosen + 1);
    }

    return count;
}

/**
 * Walks the chosen indexes in place, without recursion, so a large `size`
 * does not grow the call stack.
 *
 * @param size - How many items to choose, at most `array.length`. Size 0
 * yields `[[]]`.
 * @returns Combinations in lexicographic index order.
 */
function combinationsOf({
    array,
    size,
}: {
    array: readonly unknown[];
    size: number;
}): unknown[][] {
    const length = array.length;
    const indexes = Array.from({ length: size }, (_, position) => position);
    const result: unknown[][] = [];
    for (;;) {
        result.push(indexes.map((index) => array[index]));

        // Advance the rightmost index that still has room to move right,
        // then set every index after it to follow on by one.
        let position = size - 1;
        while (
            position >= 0 &&
            indexes[position] === length - size + position
        ) {
            position -= 1;
        }
        if (position < 0) return result;

        let nextIndex = (indexes[position] as number) + 1;
        for (; position < size; position += 1) {
            indexes[position] = nextIndex;
            nextIndex += 1;
        }
    }
}
