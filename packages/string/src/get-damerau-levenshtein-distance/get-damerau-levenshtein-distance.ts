import {
    exceedsComparisonBound,
    removeSharedEnds,
} from "../utils/distance.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetDamerauLevenshteinDistanceArgumentsType } from "./get-damerau-levenshtein-distance.type.js";

/**
 * Returns the Damerau-Levenshtein distance between two texts.
 *
 * Insertions, deletions and substitutions cost 1. Swapping two adjacent
 * units also costs 1, so `"ab"` and `"ba"` have distance 1, and text may
 * still be inserted between the swapped units, so `"ca"` and `"abc"` have
 * distance 2. When the product of the two unit lengths is over the
 * comparison bound, the result is `undefined`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * getDamerauLevenshteinDistance({ first: "ab", second: "ba" }) // 1
 * getDamerauLevenshteinDistance({ first: "ca", second: "abc" }) // 2
 * getDamerauLevenshteinDistance({ first: "kitten", second: "sitting" }) // 3
 * @see {@link getLevenshteinDistance} Counts insertions, deletions and substitutions.
 * @see {@link getHammingDistance} Counts substitutions when the lengths match.
 * @see {@link getSimilarity} Returns a score from 0 to 1 for a chosen algorithm.
 */
export function getDamerauLevenshteinDistance({
    first,
    second,
    unit = "grapheme",
}: GetDamerauLevenshteinDistanceArgumentsType): number | undefined {
    const firstUnits = splitIntoUnits(first, unit);
    const secondUnits = splitIntoUnits(second, unit);
    if (exceedsComparisonBound(firstUnits.length, secondUnits.length)) {
        return undefined;
    }

    const differing = removeSharedEnds({
        first: firstUnits,
        second: secondUnits,
    });
    const firstLength = differing.first.length;
    const secondLength = differing.second.length;
    if (firstLength === 0) return secondLength;
    if (secondLength === 0) return firstLength;

    const impossibleDistance = firstLength + secondLength;
    const width = secondLength + 2;
    const distances = new Int32Array((firstLength + 2) * width);
    distances[0] = impossibleDistance;
    for (let firstIndex = 0; firstIndex <= firstLength; firstIndex += 1) {
        distances[(firstIndex + 1) * width] = impossibleDistance;
        distances[(firstIndex + 1) * width + 1] = firstIndex;
    }

    for (let secondIndex = 0; secondIndex <= secondLength; secondIndex += 1) {
        distances[secondIndex + 1] = impossibleDistance;
        distances[width + secondIndex + 1] = secondIndex;
    }

    const lastRowByUnit = new Map<string, number>();
    for (let firstIndex = 1; firstIndex <= firstLength; firstIndex += 1) {
        const firstUnit = differing.first[firstIndex - 1] as string;
        let lastMatchingColumn = 0;
        for (
            let secondIndex = 1;
            secondIndex <= secondLength;
            secondIndex += 1
        ) {
            const secondUnit = differing.second[secondIndex - 1] as string;
            const swapRow = lastRowByUnit.get(secondUnit) ?? 0;
            const swapColumn = lastMatchingColumn;
            const cost = firstUnit === secondUnit ? 0 : 1;
            if (cost === 0) lastMatchingColumn = secondIndex;

            distances[(firstIndex + 1) * width + secondIndex + 1] = Math.min(
                (distances[firstIndex * width + secondIndex] as number) + cost,
                (distances[(firstIndex + 1) * width + secondIndex] as number) +
                    1,
                (distances[firstIndex * width + secondIndex + 1] as number) + 1,
                (distances[swapRow * width + swapColumn] as number) +
                    (firstIndex - swapRow - 1) +
                    1 +
                    (secondIndex - swapColumn - 1),
            );
        }

        lastRowByUnit.set(firstUnit, firstIndex);
    }

    return distances[(firstLength + 1) * width + secondLength + 1] as number;
}
