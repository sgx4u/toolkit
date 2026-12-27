import { readKey } from "../utils/read-key.util.js";
import { addScoreParts } from "../utils/score-parts.util.js";
import type {
    FuseRankingsArgumentsType,
    FuseRankingsEntryType,
} from "./fuse-rankings.type.js";

/**
 * Combines ranked lists into one by reciprocal rank fusion.
 *
 * The score of a key is the sum of `weight / (constant + rank)` over the lists
 * that hold it, with rank starting at 1. An item repeated inside one list
 * counts once, at its first rank. The item returned for a key is the first
 * occurrence across the lists, in list order. Results are ordered by score
 * from highest to lowest; equal scores keep that first-seen order. An empty
 * list of rankings, and lists that are all empty, give `[]`. The inputs are
 * not mutated.
 *
 * @returns Entries `{ item, score }`, best first.
 * @throws {@link RangeError} When `constant` is not a finite number of at least
 * 0, or the weight of a list is not finite.
 * @decision A weight that is not finite throws, because it would give scores
 * that cannot be ordered.
 * @decision Without `by` the item is its own key, as in `getRankingQuality`, so
 * lists of ids need no function.
 * @example
 * fuseRankings({ rankings: [["a", "b"], ["b", "c"]] }).map((entry) => entry.item)
 * // ["b", "a", "c"]
 * fuseRankings({
 *     rankings: [[{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "c" }]],
 *     by: "id",
 * }).map((entry) => entry.item.id)
 * // ["b", "a", "c"]
 * @see {@link getRankingQuality} Measures a ranking against the right answers.
 */
export function fuseRankings<Item>({
    rankings,
    by,
    constant = 60,
    weights,
}: FuseRankingsArgumentsType<Item>): FuseRankingsEntryType<Item>[] {
    if (!(constant >= 0 && constant < Infinity)) {
        throw new RangeError(
            `fuseRankings: constant must be a finite number of at least 0, received ${constant}`,
        );
    }

    // A map keeps its keys in the order they are first seen.
    const fusedByKey = new Map<unknown, { item: Item; parts: number[] }>();
    for (const [listIndex, ranking] of rankings.entries()) {
        const weight = weights?.[listIndex] ?? 1;
        if (!Number.isFinite(weight)) {
            throw new RangeError(
                `fuseRankings: weights must be finite numbers, received ${weight}`,
            );
        }

        const seen = new Set<unknown>();
        for (let index = 0; index < ranking.length; index += 1) {
            const key = readKey(ranking, index, by);
            if (seen.has(key)) continue;

            seen.add(key);
            const part = weight / (constant + index + 1);
            const fused = fusedByKey.get(key);
            if (fused === undefined)
                fusedByKey.set(key, {
                    item: ranking[index] as Item,
                    parts: [part],
                });
            else fused.parts.push(part);
        }
    }

    // The sort is stable, so equal scores keep the first-seen order.
    return [...fusedByKey.values()]
        .map(({ item, parts }) => ({ item, score: addScoreParts(parts) }))
        .sort((left, right) => right.score - left.score);
}
