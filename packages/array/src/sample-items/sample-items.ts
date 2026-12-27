import type { SampleItemsArgumentsType } from "./sample-items.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { randomIndexBelow, resolveRandom } from "../utils/random.util.js";

/**
 * Returns up to `count` distinct items in random order, without replacement.
 *
 * A `count` of `0` returns `[]`.
 *
 * The draw is a partial Fisher-Yates shuffle of a copy, so the items are
 * distinct positions of the array: equal values can still appear twice when the
 * array holds them twice. The result is a new array and the input is not
 * mutated. A `seed` makes the draw repeatable.
 *
 * @throws {@link RangeError} When `count` is not a non-negative integer.
 * @decision A `count` above the length does not throw: it returns every item, shuffled.
 * @decision `seed` wins over `random` when both are given.
 * @example
 * sampleItems({ array: [1, 2, 3, 4, 5, 6, 7, 8], count: 3, seed: 1 }) // [8, 7, 2]
 * @see {@link shuffleItems} Reorders every item.
 * @see {@link sampleWeighted} Draws with unequal chances.
 */
export function sampleItems<Item>({
    array,
    count,
    random,
    seed,
}: SampleItemsArgumentsType<Item>): Item[] {
    assertNonNegativeInteger({
        functionName: "sampleItems",
        name: "count",
        value: count,
    });

    const nextRandom = resolveRandom({
        random,
        seed,
    });
    const copy = [...array];
    const size = Math.min(count, copy.length);
    for (let index = 0; index < size; index += 1) {
        const swapIndex =
            index +
            randomIndexBelow({
                random: nextRandom,
                upperExclusive: copy.length - index,
            });
        [copy[index], copy[swapIndex]] = [
            copy[swapIndex] as Item,
            copy[index] as Item,
        ];
    }

    return copy.slice(0, size);
}
