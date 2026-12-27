import type { IterateeType } from "../types/iteratee.type.js";
import type { SortOptionsType } from "../types/sort.type.js";

/**
 * How tied items share a rank: `"minimum"` gives every tied item the first
 * rank of the tie (1, 2, 2, 4), `"dense"` gives the next rank with no gap
 * (1, 2, 2, 3), and `"average"` gives the mean of the ranks the tie occupies
 * (1, 2.5, 2.5, 4).
 */
export type RankTiesType = "minimum" | "dense" | "average";

export type GetRanksArgumentsType<Item> = SortOptionsType & {
    /** Items to rank. The array is not mutated. */
    array: readonly Item[];
    /**
     * Property key or function that produces the key. Omit it to rank the
     * items themselves.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
    /**
     * How tied items share a rank.
     *
     * @defaultValue `"minimum"`
     */
    ties?: RankTiesType;
};
