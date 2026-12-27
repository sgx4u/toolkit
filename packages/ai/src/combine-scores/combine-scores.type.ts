/** Arguments for {@link combineScores}. */
export type CombineScoresArgumentsType<Entry extends { score: number }> = {
    /**
     * The results of each search, such as one by meaning and one by words.
     * Every entry has a finite `score`, higher for a better match. The order
     * within a list does not matter.
     */
    lists: readonly (readonly Entry[])[];
    /** Returns what makes two entries the same result, such as an id. */
    by: (entry: Entry) => unknown;
    /**
     * One weight for each list, in the same order. Finite numbers of at least
     * 0 with a sum above 0.
     *
     * @defaultValue every list weighs the same
     */
    weights?: readonly number[];
};
