import type { AtStringArgumentsType } from "./at-string.type.js";
import { splitIntoUnits } from "../utils/units.util.js";

/**
 * Returns one unit of `text` at `index`.
 *
 * The call takes one arguments object. A negative index counts from the
 * end. `NaN` is read as `0`, and a fraction is cut to a whole number. An
 * index past either end, or empty text, gives `undefined`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * atString({ text: "hi", index: 0 }) // "h"
 * atString({ text: "hi", index: -1 }) // "i"
 * atString({ text: "hi", index: 5 }) // undefined
 * atString({ text: "👨‍👩‍👧‍👦", index: 0 }) // "👨‍👩‍👧‍👦"
 * @see {@link sliceString} Returns a range of units.
 * @see {@link getStringLength} Counts the units of text.
 */
export function atString({
    text,
    index,
    unit = "grapheme",
}: AtStringArgumentsType): string | undefined {
    return splitIntoUnits(text, unit).at(index);
}
