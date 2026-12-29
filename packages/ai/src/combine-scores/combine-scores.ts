import type { ScoredItemType } from "../types/scored-item.type.js";
import { assertWeights } from "../utils/assert.util.js";
import type { CombineScoresArgumentsType } from "./combine-scores.type.js";

/**
 * Merges the scored results of several searches into one list by weight, for
 * hybrid search.
 *
 * The scores of each list are first scaled so that its best is `1` and its
 * worst `0`, because a cosine similarity and a word score use different ranges;
 * a list whose scores are all equal counts `1` for each. A result then scores
 * the weighted mean of its scaled scores, with `0` for a list that does not
 * hold it. Of two entries with one key in a list, the one with the higher score
 * counts. Results with the same score keep the order they first appear in. The
 * inputs are not mutated.
 *
 * @returns Entries of an input entry and its combined score, from 0 through 1, best first. The entry is the one from the first list that holds the key.
 * @throws {@link RangeError} When a `score` is not finite, or `weights` is not one finite number of at least 0 for each list with a sum above 0.
 * @example
 * combineScores({
 *     lists: [
 *         [{ id: "a", score: 0.9 }, { id: "b", score: 0.1 }],
 *         [{ id: "b", score: 12 }, { id: "c", score: 2 }],
 *     ],
 *     by: (entry) => entry.id,
 *     weights: [3, 1],
 * })
 * // [
 * //     { item: { id: "a", score: 0.9 }, score: 0.75 },
 * //     { item: { id: "b", score: 0.1 }, score: 0.25 },
 * //     { item: { id: "c", score: 2 }, score: 0 },
 * // ]
 * @see {@link findNearestVectors} Scores items by meaning.
 */
export function combineScores<Entry extends { score: number }>({
    lists,
    by,
    weights,
}: CombineScoresArgumentsType<Entry>): ScoredItemType<Entry>[] {
    if (lists.length === 0) return [];
    const total =
        weights === undefined
            ? lists.length
            : assertWeights({
                  functionName: "combineScores",
                  weights,
                  length: lists.length,
              });

    const combined = new Map<unknown, ScoredItemType<Entry>>();
    for (let index = 0; index < lists.length; index += 1) {
        const weight = weights === undefined ? 1 : weights[index]!;
        for (const [key, { item, score }] of scaleList(lists[index]!, by)) {
            const found = combined.get(key);
            const share = (score * weight) / total;
            if (found === undefined) combined.set(key, { item, score: share });
            else found.score += share;
        }
    }

    const results = Array.from(combined.values());
    // The shares of a result in every list can add up to just above 1.
    for (const result of results) result.score = Math.min(1, result.score);

    return results.sort((first, second) => second.score - first.score);
}

/** The best entry of each key in a list, with its score scaled to 0 to 1. */
function scaleList<Entry extends { score: number }>(
    list: readonly Entry[],
    by: (entry: Entry) => unknown,
): Map<unknown, ScoredItemType<Entry>> {
    const entries = new Map<unknown, ScoredItemType<Entry>>();
    for (const item of list) {
        const { score } = item;
        if (!Number.isFinite(score)) {
            throw new RangeError(
                `combineScores: score must be a finite number, received ${score}`,
            );
        }

        const key = by(item);
        const found = entries.get(key);
        if (found === undefined) entries.set(key, { item, score });
        else if (score > found.score) entries.set(key, { item, score });
    }

    // The range covers the scores that count, one for each key.
    let lowest = Number.POSITIVE_INFINITY;
    let highest = Number.NEGATIVE_INFINITY;
    for (const { score } of entries.values()) {
        lowest = Math.min(lowest, score);
        highest = Math.max(highest, score);
    }

    const range = highest - lowest;
    for (const entry of entries.values()) {
        entry.score = range === 0 ? 1 : (entry.score - lowest) / range;
    }

    return entries;
}
