/**
 * Algorithm used by `getSimilarity`.
 *
 * `"jaro-winkler"` suits short text such as names. `"dice"` compares adjacent
 * pairs of units. `"normalized-levenshtein"` is
 * `1 - distance / max(length, length)`.
 */
export type SimilarityAlgorithmType =
    "jaro-winkler" | "dice" | "normalized-levenshtein";
