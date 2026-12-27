import type { SimilarityAlgorithmType } from "../types/similarity.type.js";
import type { StringUnitType } from "../types/string-unit.type.js";

/** Scores are from 0 to 1. */
export type GetSimilarityArgumentsType = {
    /** The first text. */
    first: string;
    /** The second text. */
    second: string;
    /**
     * Which score to return.
     *
     * `"jaro-winkler"` suits short text such as names. `"dice"` compares
     * adjacent pairs of units. `"normalized-levenshtein"` is
     * `1 - distance / max(length, length)`. Two empty texts score 1 for every
     * algorithm.
     *
     * @defaultValue `"jaro-winkler"`
     */
    algorithm?: SimilarityAlgorithmType;
    /**
     * The unit the score compares.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
