import { exceedsComparisonBound } from "../utils/distance.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetLongestCommonSubstringArgumentsType } from "./get-longest-common-substring.type.js";

/**
 * Returns the longest contiguous shared substring.
 *
 * The substring is a run of whole graphemes. Ties keep the first
 * occurrence in `first`. No shared substring returns `""`. When the
 * product of the two grapheme lengths is over the comparison bound, the
 * result is `undefined`. Nothing throws and no input is mutated.
 *
 * @example
 * getLongestCommonSubstring({ first: "abcd", second: "bc" }) // "bc"
 * getLongestCommonSubstring({ first: "abcXXXabd", second: "abdabc" }) // "abc"
 * getLongestCommonSubstring({ first: "abc", second: "xyz" }) // ""
 * @see {@link getLongestCommonSubsequence} Allows a match that is not contiguous.
 */
export function getLongestCommonSubstring({
    first,
    second,
}: GetLongestCommonSubstringArgumentsType): string | undefined {
    const firstUnits = splitIntoUnits(first);
    const secondUnits = splitIntoUnits(second);
    if (exceedsComparisonBound(firstUnits.length, secondUnits.length)) {
        return undefined;
    }

    const runs = new Uint32Array(secondUnits.length + 1);
    let bestEnd = 0;
    let bestLength = 0;
    for (const [firstIndex, firstUnit] of firstUnits.entries()) {
        for (let index = secondUnits.length; index > 0; index -= 1) {
            const run =
                secondUnits[index - 1] === firstUnit
                    ? (runs[index - 1] as number) + 1
                    : 0;
            runs[index] = run;
            if (run > bestLength) {
                bestLength = run;
                bestEnd = firstIndex + 1;
            }
        }
    }

    return firstUnits.slice(bestEnd - bestLength, bestEnd).join("");
}
