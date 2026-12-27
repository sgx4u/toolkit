import type { GetPermutationsArgumentsType } from "./get-permutations.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns every ordered arrangement of `size` items, in lexicographic index
 * order.
 *
 * Arrangements are by index, so duplicate values can give duplicate
 * permutations. A `size` of `0`, or an empty array with the default size, gives
 * `[[]]`, and a `size` above the length gives `[]`. The input is not mutated,
 * and each permutation is a new array.
 *
 * @throws {@link RangeError} When `size` is not a non-negative integer, or
 * when the result would hold more than 1,000,000 permutations. It throws
 * before building any.
 * @decision The limit counts the permutations, not the items they hold together, and a `size` above the length gives `[]` before the limit is checked.
 * @example
 * getPermutations([1, 2, 3]) // [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
 * getPermutations({ array: [1, 2, 3], size: 2 }) // [[1, 2], [1, 3], [2, 1], [2, 3], [3, 1], [3, 2]]
 * @see {@link getCombinations} Ignores order, so `[1, 2]` and `[2, 1]` are one result.
 */
export function getPermutations<Item>(array: readonly Item[]): Item[][];
export function getPermutations<Item>(
    getPermutationsArguments: GetPermutationsArgumentsType<Item>,
): Item[][];
export function getPermutations<Item>(
    input: readonly Item[] | GetPermutationsArgumentsType<Item>,
): Item[][] {
    const { array, size = array.length } =
        readArrayArguments<GetPermutationsArgumentsType<Item>>(input);
    assertNonNegativeInteger({
        functionName: "getPermutations",
        name: "size",
        value: size,
    });
    if (size > array.length) return [];

    assertResultCount({
        functionName: "getPermutations",
        count: countPermutations(array.length, size),
    });

    const permutations: Item[][] = [];
    const used: boolean[] = [];
    const chosen: Item[] = [];
    walk();

    return permutations;

    /** Extends `chosen` with every unused item, and keeps it when it is full. */
    function walk(): void {
        if (chosen.length === size) {
            permutations.push(chosen.slice());
            return;
        }

        for (let index = 0; index < array.length; index += 1) {
            if (used[index]) continue;

            used[index] = true;
            chosen.push(array[index] as Item);
            walk();
            chosen.pop();
            used[index] = false;
        }
    }
}

/** Counts the ordered arrangements of `size` items. */
function countPermutations(length: number, size: number): number {
    let count = 1;
    for (let chosen = 0; chosen < size; chosen += 1) {
        count *= length - chosen;
    }

    return count;
}
