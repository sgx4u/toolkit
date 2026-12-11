import type { ShuffleItemsArgumentsType } from "./shuffle-items.type.js";
import { copyArray } from "../utils/array.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";
import { randomIndexBelow, resolveRandom } from "../utils/random.util.js";

/**
 * Returns a new array with the same items in a random order.
 *
 * The shuffle is Fisher–Yates on a copy. The input array is not mutated.
 * An empty array returns an empty array. A value that is not an array, and
 * an arguments object whose `array` is not an array, returns `undefined`.
 *
 * Pass a bare array, or `{ array, random, seed }`. A finite `seed` selects
 * the deterministic generator and ignores `random`.
 *
 * @throws {@link RangeError} When `seed` is not finite, or when `random` returns a value outside `[0, 1)`, `NaN` included.
 * @throws {@link TypeError} When `seed` is not a number, or when `random` is present and is not a function.
 * @example
 * shuffleItems([1, 2, 3])
 * @example
 * shuffleItems({ array: [1, 2, 3], seed: 1 })
 */
export function shuffleItems<Item>(array: readonly Item[]): Item[];
export function shuffleItems<Item>(
    shuffleItemsArguments: ShuffleItemsArgumentsType<Item>,
): Item[];
export function shuffleItems(input: unknown): unknown[] | undefined;
export function shuffleItems(input: unknown): unknown[] | undefined {
    const shuffleItemsArguments =
        readArrayArguments<ShuffleItemsArgumentsType<unknown>>(input);
    if (shuffleItemsArguments === undefined) return undefined;

    const random = randomFrom(shuffleItemsArguments);
    const array = readArray(shuffleItemsArguments.array);
    if (array === undefined) return undefined;

    return shuffleCopy({ array, random });
}

/**
 * Fisher–Yates shuffle of a dense copy.
 *
 * @param array - The source array. It is not mutated.
 * @param random - A source of numbers in `[0, 1)`.
 * @returns A new permutation. An empty source returns an empty array.
 */
function shuffleCopy<Item>({
    array,
    random,
}: {
    array: readonly Item[];
    random: () => number;
}): Item[] {
    const result = copyArray(array);
    for (let index = result.length - 1; index > 0; index -= 1) {
        const swapIndex = randomIndexBelow({
            random,
            upperExclusive: index + 1,
        });
        const current = result[index] as Item;
        result[index] = result[swapIndex] as Item;
        result[swapIndex] = current;
    }

    return result;
}

/**
 * @returns A function that returns numbers in `[0, 1)`.
 */
function randomFrom(shuffleItemsArguments: {
    random?: unknown;
    seed?: unknown;
}): () => number {
    const options: { random?: unknown; seed?: unknown } = {};
    if (shuffleItemsArguments.random !== undefined) {
        options.random = shuffleItemsArguments.random;
    }

    if (shuffleItemsArguments.seed !== undefined) {
        options.seed = shuffleItemsArguments.seed;
    }

    return resolveRandom({ functionName: "shuffleItems", ...options });
}
