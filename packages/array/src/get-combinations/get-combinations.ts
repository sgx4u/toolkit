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
 * Walks the chosen indexes in place, without recursion, so a large `size`
 * does not grow the call stack.
 *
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

    const length = array.length;
    if (size > length) return [];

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
