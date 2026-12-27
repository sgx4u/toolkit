import type { VectorType } from "../types/vector.type.js";

/**
 * How two vectors are scored. `"euclidean"` scores with the distance as a
 * negative number, so that a higher score is better for all three.
 */
export type SimilarityMetricType = "cosine" | "dotProduct" | "euclidean";

/** Arguments for {@link findNearestVectors}. */
export type FindNearestVectorsArgumentsType<Item> = {
    /** The items to search. */
    items: readonly Item[];
    /** Returns the vector of an item, the same length as `query`. */
    getVector: (item: Item) => VectorType;
    /** The vector to search for. */
    query: VectorType;
    /**
     * The most matches to return. A positive integer or `Infinity`.
     *
     * @defaultValue every item that passes `filter` and `minimumScore`
     */
    count?: number;
    /**
     * How an item is scored.
     *
     * @defaultValue `"cosine"`
     */
    metric?: SimilarityMetricType;
    /**
     * The lowest score a match may have. With `"euclidean"`, `-0.5` keeps the
     * items within a distance of `0.5`. A score is compared as computed, so one
     * that is mathematically on a minimum below 1 can fall just below it.
     *
     * @defaultValue no minimum
     */
    minimumScore?: number;
    /** Returns whether an item is searched. An item left out is not scored. */
    filter?: (item: Item) => boolean;
};
