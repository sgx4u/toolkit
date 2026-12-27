import { readTextArguments } from "../utils/arguments.util.js";
import { splitIntoUnits } from "../utils/units.util.js";
import type { ReverseStringArgumentsType } from "./reverse-string.type.js";

/**
 * Reverses `text` in the chosen unit.
 *
 * The call takes the bare text or one arguments object. Graphemes stay
 * intact, so a family emoji stays one cluster. Empty text stays empty.
 * Nothing throws and no input is mutated.
 *
 * @example
 * reverseString("ab") // "ba"
 * reverseString("a😀b") // "b😀a"
 * reverseString({ text: "😀a", unit: "codePoint" }) // "a😀"
 * @see {@link splitGraphemes} Lists the graphemes of text.
 */
export function reverseString(
    input: string | ReverseStringArgumentsType,
): string {
    const { text, unit = "grapheme" } =
        readTextArguments<ReverseStringArgumentsType>(input);
    const units = splitIntoUnits(text, unit);
    units.reverse();

    return units.join("");
}
