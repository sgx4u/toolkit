import type { SimilarityAlgorithmType } from "@sgx4u/string";

/**
 * Results are best first. An earlier candidate wins a tie.
 */
export type FindClosestMatchesArgumentsType = {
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
     * @defaultValue 0
     */
    minimumScore?: number;
    /**
     * How many matches to return.
     *
     * A fraction is cut to a whole number, and a negative number or `NaN`
     * counts as `0`, which returns an empty array.
     *
     * @defaultValue 5
     */
    limit?: number;
    /**
     * Ignore case. The `text` of a match is the candidate as it was passed.
     *
     * @defaultValue true
     */
    ignoreCase?: boolean;
};
