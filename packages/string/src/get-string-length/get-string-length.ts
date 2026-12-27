import { readTextArguments } from "../utils/arguments.util.js";
import { countUnits } from "../utils/units.util.js";
import type { GetStringLengthArgumentsType } from "./get-string-length.type.js";

/**
 * Counts the units of `text`.
 *
 * The call takes the bare text or one arguments object. The default unit
 * is a grapheme, so a family emoji counts as one. Empty text is `0`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * getStringLength("a😀") // 2
 * getStringLength({ text: "👨‍👩‍👧‍👦" }) // 1
 * getStringLength({ text: "😀", unit: "codeUnit" }) // 2
 * @see {@link splitGraphemes} Lists the graphemes of text.
 * @see {@link countBytes} Counts the UTF-8 bytes of text.
 * @see {@link atString} Returns one unit at an index.
 */
export function getStringLength(
    input: string | GetStringLengthArgumentsType,
): number {
    const { text, unit = "grapheme" } =
        readTextArguments<GetStringLengthArgumentsType>(input);

    return countUnits(text, unit);
}
