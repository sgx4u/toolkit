import { toIndex } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { ReplaceRangeArgumentsType } from "./replace-range.type.js";

/**
 * Replaces the units from `start` to `end` with `replacement`.
 *
 * The call takes one arguments object. Negative indexes count from the
 * end, and both indexes are clamped like `slice`. `NaN` is `0`, and a
 * fraction is cut to a whole number. When `start` is after `end` after
 * that resolution, the text is returned unchanged. Nothing throws and no
 * input is mutated.
 *
 * @example
 * replaceRange({ text: "abcd", start: 1, end: 3, replacement: "X" }) // "aXd"
 * replaceRange({ text: "abcd", start: 3, end: 1, replacement: "X" }) // "abcd"
 * @see {@link insertString} Inserts text at an index.
 * @see {@link sliceString} Returns a range of units.
 */
export function replaceRange({
    text,
    start,
    end,
    replacement,
    unit = "grapheme",
}: ReplaceRangeArgumentsType): string {
    const units = splitIntoUnits(text, unit);
    const startIndex = toIndex(start, units.length);
    const endIndex = toIndex(end, units.length);
    if (startIndex > endIndex) return text;

    return (
        units.slice(0, startIndex).join("") +
        replacement +
        units.slice(endIndex).join("")
    );
}
