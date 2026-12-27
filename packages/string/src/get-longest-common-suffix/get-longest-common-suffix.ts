import { readTextsArguments } from "../utils/arguments.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetLongestCommonSuffixArgumentsType } from "./get-longest-common-suffix.type.js";

/**
 * Returns the longest shared grapheme suffix of `texts`.
 *
 * The call takes the bare list or one arguments object. An empty list
 * returns `""`. No shared suffix also returns `""`. A suffix never starts
 * inside a grapheme. A list of one text returns that text. The input list is
 * not mutated. Nothing throws.
 *
 * @example
 * getLongestCommonSuffix(["testing", "running"]) // "ing"
 * getLongestCommonSuffix(["a👍", "b👍"]) // "👍"
 * getLongestCommonSuffix(["a", "b"]) // ""
 * getLongestCommonSuffix([]) // ""
 * @see {@link getLongestCommonPrefix} Returns the longest shared grapheme prefix.
 * @see {@link endsWith} Reports whether the text ends with a search.
 */
export function getLongestCommonSuffix(
    input: readonly string[] | GetLongestCommonSuffixArgumentsType,
): string {
    const { texts } =
        readTextsArguments<GetLongestCommonSuffixArgumentsType>(input);
    if (texts.length === 0) return "";

    const lists = texts.map((text) => splitIntoUnits(text));
    const first = lists[0] as string[];
    let count = first.length;
    for (const units of lists.slice(1)) {
        let shared = 0;
        while (
            shared < count &&
            shared < units.length &&
            first[first.length - 1 - shared] ===
                units[units.length - 1 - shared]
        ) {
            shared += 1;
        }

        count = shared;
    }

    return first.slice(first.length - count).join("");
}
