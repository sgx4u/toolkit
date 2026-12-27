import { splitIntoUnits } from "../utils/units.util.js";
import type { GetHammingDistanceArgumentsType } from "./get-hamming-distance.type.js";

/**
 * Returns the Hamming distance between two texts of equal length.
 *
 * Each position whose units differ costs 1. Different lengths return
 * `undefined`. Two empty texts have distance 0. Nothing throws and no
 * input is mutated.
 *
 * @example
 * getHammingDistance({ first: "karolin", second: "kathrin" }) // 3
 * getHammingDistance({ first: "abc", second: "abc" }) // 0
 * getHammingDistance({ first: "ab", second: "abc" }) // undefined
 * @see {@link getLevenshteinDistance} Counts insertions, deletions and substitutions.
 * @see {@link getDamerauLevenshteinDistance} Also counts a transposition of two adjacent units.
 * @see {@link getSimilarity} Returns a score from 0 to 1 for a chosen algorithm.
 */
export function getHammingDistance({
    first,
    second,
    unit = "grapheme",
}: GetHammingDistanceArgumentsType): number | undefined {
    const firstUnits = splitIntoUnits(first, unit);
    const secondUnits = splitIntoUnits(second, unit);
    if (firstUnits.length !== secondUnits.length) return undefined;

    return firstUnits.filter((each, index) => each !== secondUnits[index])
        .length;
}
