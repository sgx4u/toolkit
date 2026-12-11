import type { GetPermutationsArgumentsType } from "./get-permutations.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns ordered permutations in lexicographic index order.
 *
 * Arrangements are by index, so duplicate values can produce duplicate
 * permutations. Permutations of `n` items are `n!`. The whole result is built
 * at once, so a call that would build more than 1,000,000 permutations throws
 * instead. The input is not mutated.
 *
 * `size` defaults to the full length. `size` of `0` returns `[[]]`. A size
 * greater than the length returns `[]`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`. An invalid `size` throws
 * before the array is checked.
 *
 * A bare array is the same as `{ array }`.
 *
 * @throws {@link TypeError} When `size` is present and is not a number.
 * @throws {@link RangeError} When `size` is present and is not a finite integer greater than or equal to 0, or when the result would have more than 1,000,000 permutations.
 */
export function getPermutations<Item>(
    array: readonly Item[],
): Item[][] | undefined;
export function getPermutations<Item>(
    getPermutationsArguments: GetPermutationsArgumentsType<Item>,
): Item[][] | undefined;
export function getPermutations(input: unknown): unknown[][] | undefined;
export function getPermutations(input: unknown): unknown[][] | undefined {
    const getPermutationsArguments =
        readArrayArguments<GetPermutationsArgumentsType<unknown>>(input);
    if (getPermutationsArguments === undefined) return undefined;

    const requestedSize =
        getPermutationsArguments.size === undefined
            ? undefined
            : assertNonNegativeInteger({
                  functionName: "getPermutations",
                  name: "size",
                  value: getPermutationsArguments.size,
              });
    const array = readArray(getPermutationsArguments.array);
    if (array === undefined) return undefined;

    const size = requestedSize ?? array.length;
    const count = permutationCount({ length: array.length, size });
    if (count === 0) return [];

    assertResultCount({
        functionName: "getPermutations",
        // The array's length always drives the count, and size, when given,
        // only lowers it; the error also shows the count.
        name: "array",
        received: array,
        count,
        results: "permutations",
    });
    return permutationsOf({ array, size });
}

/**
 * @returns The number of ordered arrangements of `size` of `length` items.
 */
function permutationCount({
    length,
    size,
}: {
    length: number;
    size: number;
}): number {
    if (size > length) return 0;

    let count = 1;
    for (let chosen = 0; chosen < size; chosen += 1) {
        count *= length - chosen;
    }

    return count;
}

/**
 * @param size - At most `array.length`. Size 0 yields `[[]]`.
 * @returns Permutations in lexicographic index order.
 */
function permutationsOf({
    array,
    size,
}: {
    array: readonly unknown[];
    size: number;
}): unknown[][] {
    const result: unknown[][] = [];
    const used: boolean[] = new Array<boolean>(array.length).fill(false);
    // `chosen` is the permutation being built, and `used` marks the indexes
    // already in it. `walk` recurses once per chosen item, at most `size`
    // deep.
    const chosen: unknown[] = [];
    const walk = (): void => {
        if (chosen.length === size) {
            result.push(chosen.slice());
            return;
        }

        for (let index = 0; index < array.length; index += 1) {
            if (used[index]) continue;

            used[index] = true;
            chosen.push(array[index] as unknown);
            walk();
            chosen.pop();
            used[index] = false;
        }
    };
    walk();
    return result;
}
