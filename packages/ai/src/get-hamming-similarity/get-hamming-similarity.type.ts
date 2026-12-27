import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link getHammingSimilarity}. */
export type GetHammingSimilarityArgumentsType = {
    /** The bytes of the first binary vector. */
    first: VectorType;
    /** The bytes of the second, the same length as `first`. */
    second: VectorType;
    /**
     * How many bits of the bytes are numbers of the vector. It leaves the
     * filling bits of the last byte out.
     *
     * @defaultValue every bit
     */
    dimensions?: number;
};
