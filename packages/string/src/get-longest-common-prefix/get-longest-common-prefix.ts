import { readTextsArguments } from "../utils/arguments.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetLongestCommonPrefixArgumentsType } from "./get-longest-common-prefix.type.js";

/**
 * Returns the longest shared grapheme prefix of `texts`.
 *
 * The call takes the bare list or one arguments object. An empty list
 * returns `""`. No shared prefix also returns `""`. A prefix never ends
 * inside a grapheme. A list of one text returns that text. The input list is
 * not mutated. Nothing throws.
 *
 * @example
 * getLongestCommonPrefix(["flower", "flow"]) // "flow"
 * getLongestCommonPrefix(["👍a", "👍b"]) // "👍"
 * getLongestCommonPrefix(["a", "b"]) // ""
 * getLongestCommonPrefix([]) // ""
 * @see {@link getLongestCommonSuffix} Returns the longest shared grapheme suffix.
 * @see {@link startsWith} Reports whether the text starts with a search.
 */
export function getLongestCommonPrefix(
    input: readonly string[] | GetLongestCommonPrefixArgumentsType,
): string {
    const { texts } =
        readTextsArguments<GetLongestCommonPrefixArgumentsType>(input);
    if (texts.length === 0) return "";

    const lists = texts.map((text) => splitIntoUnits(text));
    const first = lists[0] as string[];
    let count = first.length;
    for (const units of lists.slice(1)) {
        let shared = 0;
        while (
            shared < count &&
            shared < units.length &&
            first[shared] === units[shared]
        ) {
            shared += 1;
        }

        count = shared;
    }

    return first.slice(0, count).join("");
}
