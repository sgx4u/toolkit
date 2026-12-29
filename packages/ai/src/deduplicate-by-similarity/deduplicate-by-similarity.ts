import { assertMinimumScore } from "../utils/assert.util.js";
import { getUnitSimilarity, toUnitVectors } from "../utils/vector.util.js";
import type { DeduplicateBySimilarityArgumentsType } from "./deduplicate-by-similarity.type.js";

/**
 * Drops the items that are nearly the same as an earlier one, by the cosine
 * similarity of their vectors.
 *
 * The items are walked in order, and one is dropped when its similarity with an
 * item already kept is `minimumScore` or more. It is not compared with dropped
 * items, so a chain of small steps does not remove everything. A zero vector
 * has a similarity of `0` with everything. Every item may be compared with
 * every kept one, so the time grows with the square of the list: 3,000 items of
 * 768 numbers that are all kept take several seconds. The result is a new list
 * of the same item objects, in order.
 *
 * @throws {@link RangeError} When the vectors have different lengths, a vector holds `NaN` or `Infinity`, or `minimumScore` is `NaN`.
 * @example
 * deduplicateBySimilarity({
 *     items: [[1, 0], [1, 0.01], [0, 1]],
 *     getVector: (vector) => vector,
 *     minimumScore: 0.99,
 * })
 * // [[1, 0], [0, 1]]
 * @see {@link groupBySimilarity} Keeps every item and puts the alike together.
 */
export function deduplicateBySimilarity<Item>({
    items,
    getVector,
    minimumScore,
}: DeduplicateBySimilarityArgumentsType<Item>): Item[] {
    assertMinimumScore("deduplicateBySimilarity", minimumScore);
    const units = toUnitVectors({
        functionName: "deduplicateBySimilarity",
        items,
        getVector,
    });

    const kept: Float64Array[] = [];

    return items.filter((_item, position) => {
        const unit = units[position]!;
        const isRepeat = kept.some(
            (other) => getUnitSimilarity(other, unit) >= minimumScore,
        );
        if (!isRepeat) kept.push(unit);

        return !isRepeat;
    });
}
