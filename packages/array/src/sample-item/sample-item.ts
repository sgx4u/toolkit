import type { SampleItemArgumentsType } from "./sample-item.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { randomIndexBelow, resolveRandom } from "../utils/random.util.js";

/**
 * Returns one item chosen uniformly from the array.
 *
 * An empty array returns `undefined`, the only case where the result is not an
 * item of the array. A one-item array returns that item. A bare array is the
 * same as `{ array }`. A `seed` makes the draw repeatable. The input is not
 * mutated.
 *
 * @decision `seed` wins over `random` when both are given.
 * @example
 * sampleItem({ array: [1, 2, 3, 4, 5, 6, 7, 8], seed: 1 }) // 8
 * @see {@link sampleItems} Draws several distinct items.
 * @see {@link sampleWeighted} Draws with unequal chances.
 */
export function sampleItem<Item>(array: readonly Item[]): Item | undefined;
export function sampleItem<Item>(
    sampleItemArguments: SampleItemArgumentsType<Item>,
): Item | undefined;
export function sampleItem<Item>(
    input: readonly Item[] | SampleItemArgumentsType<Item>,
): Item | undefined {
    const { array, random, seed } =
        readArrayArguments<SampleItemArgumentsType<Item>>(input);
    const nextRandom = resolveRandom({
        random,
        seed,
    });

    return array[
        randomIndexBelow({
            random: nextRandom,
            upperExclusive: array.length,
        })
    ];
}
