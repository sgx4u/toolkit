import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link clusterVectors}. */
export type ClusterVectorsArgumentsType<Item> = {
    /** The items to cluster. */
    items: readonly Item[];
    /** Returns the vector of an item, all of one length. */
    getVector: (item: Item) => VectorType;
    /** How many clusters to make at most. A positive integer. */
    count: number;
    /**
     * Picks the starting centres. The same seed, items and settings give the
     * same clusters.
     *
     * @defaultValue 0
     */
    seed?: number | string;
    /**
     * The most rounds of moving items between clusters. A positive integer or
     * `Infinity`.
     *
     * @defaultValue 100
     */
    maximumIterations?: number;
};

/** One cluster. */
export type VectorClusterType<Item> = {
    /** The items of the cluster, in input order. */
    items: Item[];
    /**
     * The mean direction of their vectors, of length 1. It is all zeros when
     * they have none: all zero vectors, or vectors that cancel out exactly.
     */
    centroid: number[];
};
