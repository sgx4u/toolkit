import {
    exceedsComparisonBound,
    levenshteinDistance,
} from "../utils/distance.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetLevenshteinDistanceArgumentsType } from "./get-levenshtein-distance.type.js";

/**
 * Returns the Levenshtein distance between two texts.
 *
 * An insertion, deletion or substitution costs 1. Equal texts in the chosen
 * unit have distance 0. When the product of the two unit lengths is over the
 * comparison bound, the result is `undefined`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * getLevenshteinDistance({ first: "kitten", second: "sitting" }) // 3
 * getLevenshteinDistance({ first: "cat", second: "cut" }) // 1
 * getLevenshteinDistance({ first: "", second: "" }) // 0
 * @see {@link getDamerauLevenshteinDistance} Also counts a transposition of two adjacent units.
 * @see {@link getHammingDistance} Counts substitutions when the lengths match.
 * @see {@link getSimilarity} Returns a score from 0 to 1 for a chosen algorithm.
 * @see {@link getLongestCommonSubsequence} Returns the longest shared subsequence.
 */
export function getLevenshteinDistance({
    first,
    second,
    unit = "grapheme",
}: GetLevenshteinDistanceArgumentsType): number | undefined {
    const firstUnits = splitIntoUnits(first, unit);
    const secondUnits = splitIntoUnits(second, unit);
    if (exceedsComparisonBound(firstUnits.length, secondUnits.length)) {
        return undefined;
    }

    return levenshteinDistance({ first: firstUnits, second: secondUnits });
}
