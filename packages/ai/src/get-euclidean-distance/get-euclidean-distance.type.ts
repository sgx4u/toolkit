import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link getEuclideanDistance}. */
export type GetEuclideanDistanceArgumentsType = {
    /** The first vector. */
    first: VectorType;
    /** The second vector, the same length as `first`. */
    second: VectorType;
};
