import { readTextArguments } from "../utils/arguments.util.js";
import { measureDisplayWidth } from "../utils/display-width.util.js";
import type { GetDisplayWidthArgumentsType } from "./get-display-width.type.js";

/**
 * Returns the monospaced columns `text` occupies.
 *
 * The call takes the bare text or one arguments object. East Asian wide
 * and fullwidth characters are 2. Ambiguous characters are 1. Emoji
 * graphemes, including ZWJ sequences and flags, are 2. Combining marks
 * and controls, including tab, are 0. ANSI escapes are ignored unless
 * `countAnsiEscapeCodes` is true, in which case each of their code units
 * counts as 1. Empty text is `0`. Nothing throws and no input is mutated.
 *
 * @example
 * getDisplayWidth("あ") // 2
 * getDisplayWidth("a") // 1
 * getDisplayWidth("\u001b[31mred\u001b[0m") // 3
 * @see {@link truncateToDisplayWidth} Shortens text to a column budget.
 * @see {@link hasFullWidthCharacter} Reports a wide or fullwidth character.
 * @see {@link hasHalfWidthCharacter} Reports a halfwidth character.
 * @see {@link formatTextTable} Lines up rows as a text table.
 */
export function getDisplayWidth(
    input: string | GetDisplayWidthArgumentsType,
): number {
    const { text, countAnsiEscapeCodes = false } =
        readTextArguments<GetDisplayWidthArgumentsType>(input);

    return measureDisplayWidth(text, countAnsiEscapeCodes);
}
