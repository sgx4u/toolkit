import { exceedsComparisonBound } from "../utils/distance.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetLongestCommonSubsequenceArgumentsType } from "./get-longest-common-subsequence.type.js";

/**
 * Returns the longest common subsequence of two texts.
 *
 * The match does not have to be contiguous. When several subsequences
 * share the winning length, the one that appears first in `first` is
 * kept. Two empty texts return `""`. When the product of the two unit
 * lengths is over the comparison bound, the result is `undefined`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * getLongestCommonSubsequence({ first: "abc", second: "ac" }) // "ac"
 * getLongestCommonSubsequence({ first: "AGGTAB", second: "GXTXAYB" }) // "GTAB"
 * getLongestCommonSubsequence({ first: "", second: "" }) // ""
 * @see {@link getLongestCommonSubstring} Returns the longest contiguous shared run.
 * @see {@link getLevenshteinDistance} Counts the edits that turn one text into the other.
 */
export function getLongestCommonSubsequence({
    first,
    second,
    unit = "grapheme",
}: GetLongestCommonSubsequenceArgumentsType): string | undefined {
    const firstUnits = splitIntoUnits(first, unit);
    const secondUnits = splitIntoUnits(second, unit);
    if (exceedsComparisonBound(firstUnits.length, secondUnits.length)) {
        return undefined;
    }

    // The cell bound does not limit one side when the other is empty.
    if (firstUnits.length === 0 || secondUnits.length === 0) return "";

    // One row per unit of `first` and one past the end, all in one array.
    const width = secondUnits.length + 1;
    const scores = new Uint32Array((firstUnits.length + 1) * width);
    for (
        let firstIndex = firstUnits.length - 1;
        firstIndex >= 0;
        firstIndex -= 1
    ) {
        for (
            let secondIndex = secondUnits.length - 1;
            secondIndex >= 0;
            secondIndex -= 1
        ) {
            const cell = firstIndex * width + secondIndex;
            if (firstUnits[firstIndex] === secondUnits[secondIndex]) {
                scores[cell] = (scores[cell + width + 1] as number) + 1;
            } else {
                scores[cell] = Math.max(
                    scores[cell + width] as number,
                    scores[cell + 1] as number,
                );
            }
        }
    }

    const units: string[] = [];
    let firstIndex = 0;
    let secondIndex = 0;
    while (firstIndex < firstUnits.length && secondIndex < secondUnits.length) {
        if (firstUnits[firstIndex] === secondUnits[secondIndex]) {
            units.push(firstUnits[firstIndex] as string);
            firstIndex += 1;
            secondIndex += 1;
        } else if (
            (scores[(firstIndex + 1) * width + secondIndex] as number) >
            (scores[firstIndex * width + secondIndex + 1] as number)
        ) {
            firstIndex += 1;
        } else {
            secondIndex += 1;
        }
    }

    return units.join("");
}
