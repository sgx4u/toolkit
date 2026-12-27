import { toIndex } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { InsertStringArgumentsType } from "./insert-string.type.js";

/**
 * Inserts `insertion` at `index` in the chosen unit.
 *
 * The call takes one arguments object. An index equal to the length
 * appends. A negative index counts from the end. Out-of-range indexes are
 * clamped like `slice`. `NaN` is `0`, and a fraction is cut to a whole
 * number. Nothing throws and no input is mutated.
 *
 * @example
 * insertString({ text: "ac", index: 1, insertion: "b" }) // "abc"
 * insertString({ text: "a", index: 9, insertion: "b" }) // "ab"
 * insertString({ text: "abc", index: -100, insertion: "x" }) // "xabc"
 * @see {@link replaceRange} Replaces a range of units.
 * @see {@link sliceString} Returns a range of units.
 */
export function insertString({
    text,
    index,
    insertion,
    unit = "grapheme",
}: InsertStringArgumentsType): string {
    const units = splitIntoUnits(text, unit);
    const at = toIndex(index, units.length);

    return units.slice(0, at).join("") + insertion + units.slice(at).join("");
}
