import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { SplitByLengthArgumentsType } from "./split-by-length.type.js";

/**
 * Splits `text` into pieces of `length` units.
 *
 * Pieces do not overlap. Graphemes are the default unit. The last piece
 * may be shorter than `length`. Empty text, or a length of `0` after
 * clamping, gives `[]`. The result is a separate array. Nothing throws and
 * no input is mutated.
 *
 * @example
 * splitByLength({ text: "abcdef", length: 2 }) // ["ab", "cd", "ef"]
 * splitByLength({ text: "abcd", length: 3 }) // ["abc", "d"]
 * splitByLength({ text: "", length: 2 }) // []
 * @see {@link getNgrams} Returns overlapping groups of units.
 * @see {@link sliceString} Returns one range of units.
 */
export function splitByLength({
    text,
    length,
    unit = "grapheme",
}: SplitByLengthArgumentsType): string[] {
    const size = toCount(length);
    if (size === 0) return [];

    const units = splitIntoUnits(text, unit);
    const pieces: string[] = [];
    for (let index = 0; index < units.length; index += size) {
        pieces.push(units.slice(index, index + size).join(""));
    }

    return pieces;
}
