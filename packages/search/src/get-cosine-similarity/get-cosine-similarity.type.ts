export type GetCosineSimilarityArgumentsType = {
    /**
     * The first vector. An array or a typed array such as `Float32Array`. The
     * vector is not mutated.
     */
    first: ArrayLike<number>;
    /**
     * The second vector, the same length as `first`. An array or a typed
     * array. The vector is not mutated.
     */
    second: ArrayLike<number>;
};
