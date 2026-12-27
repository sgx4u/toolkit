/** How `mergeDeep` combines two arrays found at the same place. */
export type ArrayMergeType = "replace" | "concat" | "mergeByIndex";

/** The arguments of `mergeDeep`. */
export type MergeDeepArgumentsType = {
    /** The objects to merge. A later one wins. */
    objects: readonly object[];
    /**
     * `"replace"` takes the later array, `"concat"` joins them and `"mergeByIndex"` merges the
     * items at the same position.
     *
     * @defaultValue `"replace"`
     */
    arrays?: ArrayMergeType;
};
