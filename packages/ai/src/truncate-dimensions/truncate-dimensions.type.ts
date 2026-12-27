import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link truncateDimensions}. */
export type TruncateDimensionsArgumentsType = {
    /** The full vector. */
    vector: VectorType;
    /**
     * How many numbers to keep, from the start. A positive integer, at most
     * the length of `vector`.
     */
    dimensions: number;
};
