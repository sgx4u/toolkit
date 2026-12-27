import type { VectorType } from "../types/vector.type.js";

/** Arguments for {@link getMeanVector}. */
export type GetMeanVectorArgumentsType = {
    /** The vectors to average, all of one length. */
    vectors: readonly VectorType[];
    /**
     * One weight for each vector, in the same order. Finite numbers of at
     * least 0 with a sum above 0.
     *
     * @defaultValue every vector weighs the same
     */
    weights?: readonly number[];
};
