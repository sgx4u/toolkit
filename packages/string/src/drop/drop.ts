import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { DropArgumentsType } from "./drop.type.js";

/**
 * Removes `count` units from the start of `text`.
 *
 * The call takes one arguments object. A count of `0`, `NaN` or a negative
 * number leaves the text unchanged. A fraction is cut to a whole number. A
 * count past the length gives `""`. Nothing throws and no input is mutated.
 *
 * @example
 * drop({ text: "hello", count: 2 }) // "llo"
 * drop({ text: "hello", count: 0 }) // "hello"
 * @see {@link dropLast} Removes units from the end.
 * @see {@link take} Returns the first units.
 * @see {@link sliceString} Returns a range of units.
 */
export function drop({
    text,
    count,
    unit = "grapheme",
}: DropArgumentsType): string {
    const units = splitIntoUnits(text, unit);

    return units.slice(toCount(count, units.length)).join("");
}
