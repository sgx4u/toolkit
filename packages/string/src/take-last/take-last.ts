import { toCount } from "../utils/count.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { TakeLastArgumentsType } from "./take-last.type.js";

/**
 * Returns the last `count` units of `text`.
 *
 * The call takes one arguments object. A count of `0`, `NaN` or a negative
 * number gives `""`. A fraction is cut to a whole number. A count past the
 * length returns the whole text. Nothing throws and no input is mutated.
 *
 * @example
 * takeLast({ text: "hello", count: 2 }) // "lo"
 * takeLast({ text: "hello", count: 0 }) // ""
 * @see {@link take} Returns the first units.
 * @see {@link dropLast} Removes units from the end.
 */
export function takeLast({
    text,
    count,
    unit = "grapheme",
}: TakeLastArgumentsType): string {
    const units = splitIntoUnits(text, unit);
    const kept = toCount(count, units.length);

    return units.slice(units.length - kept).join("");
}
