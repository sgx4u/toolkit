import type { ScoredItemType } from "../types/scored-item.type.js";
import type { VectorType } from "../types/vector.type.js";
import { assertCount, assertMinimumScore } from "../utils/assert.util.js";
import { createBestList } from "../utils/best.util.js";
import {
    assertFiniteResult,
    assertSameLength,
    getLength,
    getSimilarityToUnit,
    toUnitVector,
} from "../utils/vector.util.js";
import type {
    FindNearestVectorsArgumentsType,
    SimilarityMetricType,
} from "./find-nearest-vectors.type.js";

/**
 * Returns the items whose vectors are the closest to a query vector, best
 * first.
 *
 * Every item is compared, so the answer is exact: the same as scoring all of
 * them, sorting, and taking the first `count`. Items with the same score keep
 * their input order. A zero vector has a cosine similarity of `0` with
 * everything. An empty list gives `[]`. The inputs are not mutated.
 *
 * The work grows with the number of items times the length of a vector. One
 * search of 100,000 vectors of 768 numbers for the best 10 takes between a
 * tenth and a third of a second on a desktop computer. Past a few hundred
 * thousand vectors, use a vector database.
 *
 * @returns Entries of an item and its score.
 * @throws {@link RangeError} When a vector and `query` have different lengths, a vector holds `NaN` or `Infinity`, `count` is not a positive integer or `Infinity`, or `minimumScore` is `NaN`.
 * @example
 * findNearestVectors({
 *     items: [
 *         { name: "cat", vector: [1, 0] },
 *         { name: "car", vector: [0, 1] },
 *     ],
 *     getVector: (item) => item.vector,
 *     query: [1, 0],
 *     count: 1,
 * })
 * // [{ item: { name: "cat", vector: [1, 0] }, score: 1 }]
 * @see {@link createVectorIndex} Holds vectors that are searched again and again.
 * @see {@link combineScores} Merges these scores with those of a text search.
 */
export function findNearestVectors<Item>({
    items,
    getVector,
    query,
    count = Number.POSITIVE_INFINITY,
    metric = "cosine",
    minimumScore = Number.NEGATIVE_INFINITY,
    filter,
}: FindNearestVectorsArgumentsType<Item>): ScoredItemType<Item>[] {
    assertCount({
        functionName: "findNearestVectors",
        name: "count",
        value: count,
    });
    assertMinimumScore("findNearestVectors", minimumScore);
    const score = createScorer(metric, query);

    const best = createBestList(count);
    for (let position = 0; position < items.length; position += 1) {
        const item = items[position]!;
        if (filter !== undefined && !filter(item)) continue;
        const vector = getVector(item);
        assertSameLength("findNearestVectors", query.length, vector.length);
        const value = score(vector);
        if (value >= minimumScore) best.offer(position, value);
    }

    return best
        .take()
        .map(({ position, score }) => ({ item: items[position]!, score }));
}

/** Returns the function that scores one vector against the query. */
function createScorer(
    metric: SimilarityMetricType,
    query: VectorType,
): (vector: VectorType) => number {
    assertFiniteResult("findNearestVectors", getLength(query));
    if (metric === "cosine") {
        const unit = toUnitVector("findNearestVectors", query);
        return (vector) =>
            getSimilarityToUnit("findNearestVectors", unit, vector);
    }

    return (vector) => {
        let total = 0;
        for (let index = 0; index < query.length; index += 1) {
            if (metric === "dotProduct") {
                total += query[index]! * vector[index]!;
            } else {
                total += (query[index]! - vector[index]!) ** 2;
            }
        }

        assertFiniteResult("findNearestVectors", total);

        return metric === "dotProduct" ? total : 0 - Math.sqrt(total);
    };
}
