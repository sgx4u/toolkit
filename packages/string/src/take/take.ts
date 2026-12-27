import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { TakeArgumentsType } from "./take.type.js";

/**
 * Returns the first `count` units of `text`.
 *
 * The call takes one arguments object. A count of `0`, `NaN` or a negative
 * number gives `""`. A fraction is cut to a whole number. A count past the
 * length returns the whole text. Nothing throws and no input is mutated.
 *
 * @example
 * take({ text: "hello", count: 2 }) // "he"
 * take({ text: "👨‍👩‍👧‍👦ab", count: 1 }) // "👨‍👩‍👧‍👦"
 * take({ text: "hello", count: 0 }) // ""
 * @see {@link takeLast} Returns the last units.
 * @see {@link drop} Removes units from the start.
 * @see {@link sliceString} Returns a range of units.
 */
export function take({
    text,
    count,
    unit = "grapheme",
}: TakeArgumentsType): string {
    return splitIntoUnits(text, unit, toCount(count)).join("");
}
