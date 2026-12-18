import type { ShuffleItemsArgumentsType } from "./shuffle-items.type.js";
import { readArrayArguments } from "../utils/arguments.util.js";
import { randomIndexBelow, resolveRandom } from "../utils/random.util.js";

/**
 * Returns a new array with the same items in a random order.
 *
 * The shuffle is Fisher-Yates on a copy, so the input is not mutated and the
 * result is a new array. An empty array gives `[]`, and a one-item array gives
 * a copy of it. A `seed` makes the order repeatable.
 *
 * @decision `seed` wins over `random` when both are given.
 * @example
 * shuffleItems({ array: [1, 2, 3], seed: 1 }) // the same permutation on every run
 * shuffleItems([1, 2, 3]) // the same as `shuffleItems({ array: [1, 2, 3] })`
 * @see {@link sampleItems} Draws only some of the items.
 */
export function shuffleItems<Item>(array: readonly Item[]): Item[];
export function shuffleItems<Item>(
    shuffleItemsArguments: ShuffleItemsArgumentsType<Item>,
): Item[];
export function shuffleItems<Item>(
    input: readonly Item[] | ShuffleItemsArgumentsType<Item>,
): Item[] {
    const { array, random, seed } =
        readArrayArguments<ShuffleItemsArgumentsType<Item>>(input);
    const nextRandom = resolveRandom({
        random,
        seed,
    });

    const result = [...array];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const swapIndex = randomIndexBelow({
            random: nextRandom,
            upperExclusive: index + 1,
        });
        [result[index], result[swapIndex]] = [
            result[swapIndex] as Item,
            result[index] as Item,
        ];
    }

    return result;
}
