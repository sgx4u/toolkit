import { padToLength } from "../utils/padding.util.js";
import type { PadArgumentsType } from "./pad.type.js";

/**
 * Pads `text` out to `maximumLength` units.
 *
 * The call takes one arguments object. The default alignment is center. A
 * string that is already long enough is returned unchanged. `NaN` and a
 * negative length are `0`, and a fraction is cut to a whole number. An empty
 * `padString` leaves the text unchanged. The padding added is at most 1,000,000
 * code units, and the text is never cut. With
 * `unit: "column"` the text is padded to a width in a fixed-width font, and a
 * wide `padString` that no longer fits is left out. Nothing throws and no input
 * is mutated.
 *
 * @example
 * pad({ text: "a", maximumLength: 3 }) // " a "
 * pad({ text: "abcd", maximumLength: 3 }) // "abcd"
 * pad({ text: "a", maximumLength: 4, align: "start" }) // "   a"
 * pad({ text: "你好", maximumLength: 6, unit: "column" }) // " 你好 "
 * @see {@link padStart} Pads on the left.
 * @see {@link padEnd} Pads on the right.
 */
export function pad({
    text,
    maximumLength,
    padString = " ",
    align = "center",
    unit = "grapheme",
}: PadArgumentsType): string {
    return padToLength(text, maximumLength, padString, align, unit);
}
