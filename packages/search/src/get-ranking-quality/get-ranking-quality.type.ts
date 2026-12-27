import type { IterateeType } from "../types/iteratee.type.js";

export type GetRankingQualityArgumentsType<Item> = {
    /**
     * What a search or retrieval returned, best first. Rank 1 is the first
     * item. A key that comes again keeps its place and counts for nothing.
     */
    ranking: readonly Item[];
    /**
     * The keys that are right answers: a list, or a map from key to grade for
     * answers that are not equally good, where a higher grade is better. A key
     * of a list has grade `1`. A grade that is not a finite number above 0
     * means not relevant. A key the list repeats counts once. Keys compare with
     * SameValueZero, so the number `1` is not the text `"1"`.
     */
    relevant: readonly unknown[] | ReadonlyMap<unknown, number>;
    /**
     * Property key or function that produces the key of an item of `ranking`.
     *
     * @defaultValue The item is its own key.
     */
    by?: IterateeType<Item>;
    /**
     * Only the first `k` places of `ranking` are measured. A fraction is cut to
     * a whole number. A number below 1 or `NaN` measures nothing, so the result
     * is `undefined`.
     * `Infinity` measures as without `k`.
     *
     * @defaultValue The whole ranking.
     */
    k?: number;
};

/** How good one ranking is. Every measure is from 0 to 1, higher is better. */
export type RankingQualityType = {
    /**
     * Share of the measured places that hold a relevant key: the hits divided
     * by `k`, even when the ranking is shorter, or by the length of the ranking
     * without `k`. An empty ranking has `0`.
     */
    precision: number;
    /** Share of the relevant keys that are in the measured places. */
    recall: number;
    /**
     * `1` divided by the rank of the first relevant item, or `0` when none is
     * in the measured places. Its mean over many queries is the MRR.
     */
    reciprocalRank: number;
    /**
     * Normalized discounted cumulative gain: the sum of
     * `grade / log2(rank + 1)` over the hits, divided by that sum for the best
     * possible order of all relevant keys, cut to `k`.
     */
    ndcg: number;
};
