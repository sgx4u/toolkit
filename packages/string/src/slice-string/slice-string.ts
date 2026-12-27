import { readTextArguments } from "../utils/arguments.util.js";
import { toIndex } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { SliceStringArgumentsType } from "./slice-string.type.js";

/**
 * Returns a slice of `text` in the chosen unit.
 *
 * The call takes the bare text or one arguments object. Indexes work like
 * `String.prototype.slice`, including negative indexes that count from the
 * end. `NaN` is `0`, and a fraction is cut to a whole number. An omitted
 * `end` keeps the tail. The result may be empty. Nothing throws and no
 * input is mutated.
 *
 * @example
 * sliceString({ text: "hello", start: 1, end: 4 }) // "ell"
 * sliceString({ text: "hello", start: -2 }) // "lo"
 * sliceString("hello") // "hello"
 * @see {@link take} Returns the first units.
 * @see {@link atString} Returns one unit at an index.
 * @see {@link drop} Removes units from the start.
 * @see {@link getNgrams} Returns overlapping groups of units.
 * @see {@link insertString} Inserts text at an index.
 * @see {@link replaceRange} Replaces a range of units.
 */
export function sliceString(input: string | SliceStringArgumentsType): string {
    const {
        text,
        start = 0,
        end,
        unit = "grapheme",
    } = readTextArguments<SliceStringArgumentsType>(input);
    const units = splitIntoUnits(text, unit);
    const startIndex = toIndex(start, units.length);
    const endIndex =
        end === undefined ? units.length : toIndex(end, units.length);

    return units.slice(startIndex, endIndex).join("");
}
