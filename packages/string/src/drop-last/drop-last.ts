import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { DropLastArgumentsType } from "./drop-last.type.js";

/**
 * Removes `count` units from the end of `text`.
 *
 * The call takes one arguments object. A count of `0`, `NaN` or a negative
 * number leaves the text unchanged. A fraction is cut to a whole number. A
 * count past the length gives `""`. Nothing throws and no input is mutated.
 *
 * @example
 * dropLast({ text: "hello", count: 2 }) // "hel"
 * dropLast({ text: "hello", count: 0 }) // "hello"
 * @see {@link drop} Removes units from the start.
 * @see {@link takeLast} Returns the last units.
 */
export function dropLast({
    text,
    count,
    unit = "grapheme",
}: DropLastArgumentsType): string {
    const units = splitIntoUnits(text, unit);
    const removed = toCount(count, units.length);

    return units.slice(0, units.length - removed).join("");
}
