import { toCount } from "../utils/count.util.js";
import { readKey } from "../utils/read-key.util.js";
import type {
    GetRankingQualityArgumentsType,
    RankingQualityType,
} from "./get-ranking-quality.type.js";

/**
 * Measures how good a ranking is against the answers known to be right:
 * precision, recall, reciprocal rank and nDCG.
 *
 * Use it to compare two search or retrieval setups on queries whose right
 * answers you have listed. Each call measures one query; to compare setups,
 * average each measure over the queries. `k` measures the first `k` places
 * only, as in "recall at 5". The inputs are not mutated and nothing throws.
 *
 * @returns `{ precision, recall, reciprocalRank, ndcg }`, or `undefined` when
 * no key is relevant or `k` is below 1. Leave such a query out of an average.
 * @example
 * getRankingQuality({ ranking: ["a", "b", "c", "d"], relevant: ["b", "d"] })
 * // { precision: 0.5, recall: 1, reciprocalRank: 0.5, ndcg: 0.6509209298071326 }
 * getRankingQuality({ ranking: [{ id: 7 }, { id: 8 }], relevant: [7], by: "id", k: 1 })
 * // { precision: 1, recall: 1, reciprocalRank: 1, ndcg: 1 }
 * getRankingQuality({ ranking: ["a"], relevant: [] }) // undefined
 * @see {@link fuseRankings} Joins rankings, which this can then compare.
 * @see {@link rankTexts} Ranks texts against a query.
 */
export function getRankingQuality<Item>({
    ranking,
    relevant,
    by,
    k = Infinity,
}: GetRankingQualityArgumentsType<Item>): RankingQualityType | undefined {
    const cut = toCount(k);
    const grades = readGrades(relevant);
    if (grades.size === 0 || cut === 0) return undefined;

    const found = new Set<unknown>();
    let firstRank = 0;
    let gain = 0;
    const measured = Math.min(cut, ranking.length);
    for (let index = 0; index < measured; index += 1) {
        const key = readKey(ranking, index, by);
        const grade = grades.get(key);
        if (grade === undefined || found.has(key)) continue;

        found.add(key);
        if (firstRank === 0) firstRank = index + 1;
        gain += discount(grade, index);
    }

    const bestGain = [...grades.values()]
        .sort((left, right) => right - left)
        .slice(0, cut)
        .reduce((sum, grade, index) => sum + discount(grade, index), 0);
    const places = cut === Infinity ? ranking.length : cut;

    return {
        precision: places === 0 ? 0 : found.size / places,
        recall: found.size / grades.size,
        reciprocalRank: firstRank === 0 ? 0 : 1 / firstRank,
        ndcg: gain / bestGain,
    };
}

/** The grade of each relevant key; a key that is not relevant is left out. */
function readGrades(
    relevant: readonly unknown[] | ReadonlyMap<unknown, number>,
): Map<unknown, number> {
    if (!("get" in relevant)) {
        return new Map(relevant.map((key) => [key, 1]));
    }

    return new Map(
        [...relevant].filter(([, grade]) => grade > 0 && grade < Infinity),
    );
}

/** The gain of a hit at `index`, which starts at 0: `grade / log2(rank + 1)`. */
function discount(grade: number, index: number): number {
    return grade / Math.log2(index + 2);
}
