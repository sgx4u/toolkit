import type { SampleWeightedArgumentsType } from "./sample-weighted.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import { resolveRandom } from "../utils/random.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Draws items with probability proportional to their weight.
 *
 * An item with weight `0` is never drawn. Without replacement the items are
 * distinct and come in draw order, so `count` is at most the number of items
 * with a positive weight. With replacement an item can repeat, and `count` is
 * limited to 1,000,000. A `count` of `0` returns `[]` when the weights are
 * usable. The weights are read once per item, before anything is drawn. A
 * `seed` makes the draw repeatable. The input is not mutated, and the result is
 * a new array.
 *
 * @throws {@link RangeError} When `count` is not a non-negative integer, when a weight is negative, when the weights do not add up to a finite number above 0 (an empty array included), or when `count` is above the number of positively weighted items without replacement or above 1,000,000 with replacement.
 * @decision `seed` wins over `random` when both are given.
 * @decision Without replacement every item with a positive weight gets a key and is sorted, also for a small `count`.
 * @example
 * sampleWeighted({ array: ["a", "b"], weight: (item) => (item === "a" ? 1 : 3) }) // ["b"] three times out of four
 * sampleWeighted({ array: ["a", "b", "c", "d"], weight: (item) => ({ a: 1, b: 3, c: 0, d: 6 })[item] as number, count: 3, seed: 1 }) // ["d", "a", "b"]
 * @see {@link sampleItems} Draws distinct items with equal chances.
 * @see {@link sampleItem} Draws one item with equal chances.
 * @see {@link distributeItems} Places items into groups by weight.
 */
export function sampleWeighted<Item>({
    array,
    weight,
    count = 1,
    replacement = false,
    random,
    seed,
}: SampleWeightedArgumentsType<Item>): Item[] {
    assertNonNegativeInteger({
        functionName: "sampleWeighted",
        name: "count",
        value: count,
    });
    const weights = readWeights({ array, weight });
    const nextRandom = resolveRandom({
        random,
        seed,
    });
    if (replacement) {
        assertResultCount({ functionName: "sampleWeighted", count });

        return drawWithReplacement({ array, weights, count, nextRandom });
    }

    return drawWithoutReplacement({ array, weights, count, nextRandom });
}

/** Reads every weight once and checks that none is negative and the total is usable. */
function readWeights<Item>({
    array,
    weight,
}: Pick<SampleWeightedArgumentsType<Item>, "array" | "weight">): number[] {
    const readWeight = resolveIteratee(weight);
    let total = 0;
    const weights = array.map((item, index) => {
        const value = readWeight(item, index, array);
        if (value < 0) {
            throw new RangeError(
                `sampleWeighted: each weight must be at least 0, received ${value}`,
            );
        }

        total += value;

        return value;
    });
    if (!(total > 0 && total < Infinity)) {
        throw new RangeError(
            `sampleWeighted: the weights must add up to a finite number above 0, received ${total}`,
        );
    }

    return weights;
}

/** Walks the running totals with a binary search for each draw. */
function drawWithReplacement<Item>({
    array,
    weights,
    count,
    nextRandom,
}: {
    array: readonly Item[];
    weights: readonly number[];
    count: number;
    nextRandom: () => number;
}): Item[] {
    let total = 0;
    const runningTotals = weights.map((value) => (total += value));

    return Array.from({ length: count }, () => {
        const target = nextRandom() * total;
        let low = 0;
        let high = runningTotals.length - 1;
        while (low < high) {
            const middle = (low + high) >> 1;
            if ((runningTotals[middle] as number) > target) high = middle;
            else low = middle + 1;
        }

        return array[low] as Item;
    });
}

/**
 * Gives each positive-weight item the key `ln(random) / weight` and keeps the
 * `count` largest keys. That order has the same odds as drawing one item at a
 * time and removing it (Efraimidis and Spirakis).
 */
function drawWithoutReplacement<Item>({
    array,
    weights,
    count,
    nextRandom,
}: {
    array: readonly Item[];
    weights: readonly number[];
    count: number;
    nextRandom: () => number;
}): Item[] {
    const keyed: { item: Item; key: number }[] = [];
    weights.forEach((value, index) => {
        if (value > 0) {
            keyed.push({
                item: array[index] as Item,
                key: Math.log(nextRandom()) / value,
            });
        }
    });
    if (count > keyed.length) {
        throw new RangeError(
            `sampleWeighted: count must be at most the number of items with a positive weight (${keyed.length}), received ${count}`,
        );
    }

    return keyed
        .sort(compareKeysDescending)
        .slice(0, count)
        .map(({ item }) => item);
}

/** Orders keys from largest to smallest, and equal keys (such as `-Infinity`) as equal. */
function compareKeysDescending(
    left: { key: number },
    right: { key: number },
): number {
    if (left.key === right.key) return 0;

    return left.key < right.key ? 1 : -1;
}
