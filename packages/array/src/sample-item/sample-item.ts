import type { SampleItemArgumentsType } from "./sample-item.type.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";
import { randomIndexBelow, resolveRandom } from "../utils/random.util.js";

/**
 * Returns one item chosen uniformly from the array.
 *
 * An empty array returns `undefined`. A value that is not an array, and an
 * arguments object whose `array` is not an array, also returns `undefined`.
 * The input array is not mutated.
 *
 * Pass a bare array, or `{ array, random, seed }`. A finite `seed` selects
 * the deterministic generator and ignores `random`.
 *
 * @returns The chosen item, or `undefined` when there is nothing to draw.
 * @throws {@link RangeError} When `seed` is not finite, or when `random` returns a value outside `[0, 1)`, `NaN` included.
 * @throws {@link TypeError} When `seed` is not a number, or when `random` is present and is not a function.
 * @example
 * sampleItem([1, 2, 3])
 * @example
 * sampleItem({ array: [1, 2, 3], seed: 1 })
 */
export function sampleItem<Item>(array: readonly Item[]): Item | undefined;
export function sampleItem<Item>(
    sampleItemArguments: SampleItemArgumentsType<Item>,
): Item | undefined;
export function sampleItem(input: unknown): unknown;
export function sampleItem(input: unknown): unknown {
    const sampleItemArguments =
        readArrayArguments<SampleItemArgumentsType<unknown>>(input);
    if (sampleItemArguments === undefined) return undefined;

    const array = readArray(sampleItemArguments.array);
    if (array === undefined) return undefined;

    // Resolved before the empty check, so a bad seed or random throws for
    // [] too, as in shuffleItems and sampleItems.
    const random = randomFrom(sampleItemArguments);
    if (array.length === 0) return undefined;

    const index = randomIndexBelow({
        random,
        upperExclusive: array.length,
    });
    return array[index] as unknown;
}

/**
 * @returns A function that returns numbers in `[0, 1)`.
 */
function randomFrom(sampleItemArguments: {
    random?: unknown;
    seed?: unknown;
}): () => number {
    const options: { random?: unknown; seed?: unknown } = {};
    if (sampleItemArguments.random !== undefined) {
        options.random = sampleItemArguments.random;
    }

    if (sampleItemArguments.seed !== undefined) {
        options.seed = sampleItemArguments.seed;
    }

    return resolveRandom({ functionName: "sampleItem", ...options });
}
