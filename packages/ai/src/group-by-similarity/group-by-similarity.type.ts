import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link groupBySimilarity}. */
export type GroupBySimilarityArgumentsType<Item> = {
    /** The items to group. */
    items: readonly Item[];
    /** Returns the vector of an item, all of one length. */
    getVector: (item: Item) => VectorType;
    /**
     * The lowest cosine similarity a member may have with the first item of its
     * group. Models differ, so measure it on your own data. A score is compared
     * as computed, so one that is mathematically on a minimum below 1 can fall
     * just below it.
     */
    minimumScore: number;
    /**
     * The fewest items that make a group. A positive integer.
     *
     * @defaultValue 2
     */
    minimumSize?: number;
};

/** The groups found and what is left. */
export type SimilarityGroupsType<Item> = {
    /** The groups, each with its most central item first. */
    groups: Item[][];
    /** The items in no group, in input order. */
    ungrouped: Item[];
};
