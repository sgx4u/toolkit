import type { SimilarityAlgorithmType } from "@sgx4u/string";

/**
 * The highest score wins. An earlier candidate wins a tie.
 */
export type FindClosestMatchArgumentsType = {
    /** The text to compare with each candidate. */
    text: string;
    /** Candidates in the order they should break ties. */
    candidates: readonly string[];
    /**
     * The score used to rank candidates.
     *
     * @defaultValue `"jaro-winkler"`
     */
    algorithm?: SimilarityAlgorithmType;
    /**
     * Scores strictly below this number are skipped.
     *
     * A score equal to `minimumScore` is still eligible. `0` keeps every
     * finite score.
     *
     * @defaultValue 0
     */
    minimumScore?: number;
    /**
     * Ignore case. The `text` of a match is the candidate as it was passed.
     *
     * @defaultValue true
     */
    ignoreCase?: boolean;
};
