import type { SampleItemsArgumentsType } from "./sample-items.type.js";
import { copyArray } from "../utils/array.util.js";
import { rangeError } from "../utils/errors.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { randomIndexBelow, resolveRandom } from "../utils/random.util.js";

/**
 * Returns `count` distinct items in random order, without replacement.
 *
 * The draw is a partial Fisher–Yates shuffle: only the prefix of length
 * `count` is swapped, each position with a random later index, and that
 * prefix is returned. The input array is not mutated.
 *
 * `count` of `0` returns an empty array. A count greater than the array
 * length throws. A value that is not an arguments object, or whose `array` is
 * not an array, returns `undefined`.
 *
 * @returns A new array of `count` items, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `count` is not a number, when `seed` is not a number, or when `random` is present and is not a function.
 * @throws {@link RangeError} When `count` is not a finite integer greater than or equal to 0, when `count` is greater than the array length, when `seed` is not finite, or when `random` returns a value outside `[0, 1)`, `NaN` included.
 */
export function sampleItems<Item>(
    sampleItemsArguments: SampleItemsArgumentsType<Item>,
): Item[] | undefined;
export function sampleItems(input: unknown): unknown[] | undefined;
export function sampleItems(input: unknown): unknown[] | undefined {
    const sampleItemsArguments =
        readArgumentRecord<SampleItemsArgumentsType<unknown>>(input);
    if (sampleItemsArguments === undefined) return undefined;

    const array = readArray(sampleItemsArguments.array);
    if (array === undefined) return undefined;

    const count = assertNonNegativeInteger({
        functionName: "sampleItems",
        name: "count",
        value: sampleItemsArguments.count,
    });
    const random = randomFrom(sampleItemsArguments);
    if (count > array.length) {
        throw rangeError({
            functionName: "sampleItems",
            name: "count",
            requirement: `less than or equal to the array length ${array.length}`,
            received: count,
        });
    }

    return samplePrefix({ array, count, random });
}

/**
 * @returns A function that returns numbers in `[0, 1)`.
 */
function randomFrom(sampleItemsArguments: {
    random?: unknown;
    seed?: unknown;
}): () => number {
    const options: { random?: unknown; seed?: unknown } = {};
    if (sampleItemsArguments.random !== undefined) {
        options.random = sampleItemsArguments.random;
    }

    if (sampleItemsArguments.seed !== undefined) {
        options.seed = sampleItemsArguments.seed;
    }

    return resolveRandom({ functionName: "sampleItems", ...options });
}

/**
 * Partial Fisher–Yates. The returned prefix has length `count`.
 *
 * @param array - The source array. It is not mutated.
 * @param count - How many items to keep. It is within the array length.
 * @param random - A source of numbers in `[0, 1)`.
 * @returns A new array of `count` distinct items.
 */
function samplePrefix<Item>({
    array,
    count,
    random,
}: {
    array: readonly Item[];
    count: number;
    random: () => number;
}): Item[] {
    const copy = copyArray(array);
    for (let index = 0; index < count; index += 1) {
        const swapIndex =
            index +
            randomIndexBelow({ random, upperExclusive: copy.length - index });
        const current = copy[index] as Item;
        copy[index] = copy[swapIndex] as Item;
        copy[swapIndex] = current;
    }

    return copy.slice(0, count);
}
