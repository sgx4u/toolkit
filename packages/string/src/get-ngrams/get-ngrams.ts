import { readTextArguments } from "../utils/arguments.util.js";
import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { GetNgramsArgumentsType } from "./get-ngrams.type.js";

/**
 * Returns overlapping groups of units from `text`.
 *
 * The call takes the bare text or one arguments object. The text is split
 * into units (graphemes by default), and each group is `size` units joined
 * together (2 by default), starting one unit later each time, so `"hello"`
 * with size `2` is `["he", "el", "ll", "lo"]`. There is no padding. A text
 * with fewer units than `size`, an empty text, or a size of `0` after
 * clamping, gives `[]`. The result is a separate array. Nothing throws and no
 * input is mutated.
 *
 * @example
 * getNgrams("abcd") // ["ab", "bc", "cd"]
 * getNgrams({ text: "ab", size: 5 }) // []
 * getNgrams("hello") // ["he", "el", "ll", "lo"]
 * @see {@link splitGraphemes} Lists the graphemes of text.
 * @see {@link sliceString} Returns a range of units.
 * @see {@link splitByLength} Splits text into non-overlapping pieces.
 */
export function getNgrams(input: string | GetNgramsArgumentsType): string[] {
    const {
        text,
        size = 2,
        unit = "grapheme",
    } = readTextArguments<GetNgramsArgumentsType>(input);
    const groupSize = toCount(size);
    const units = splitIntoUnits(text, unit);
    if (groupSize === 0) return [];

    const groups: string[] = [];
    for (let index = 0; index <= units.length - groupSize; index += 1) {
        groups.push(units.slice(index, index + groupSize).join(""));
    }

    return groups;
}
