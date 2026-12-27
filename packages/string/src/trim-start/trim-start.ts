import { readTextArguments } from "../utils/arguments.util.js";
import { trimUnits } from "../utils/trim.util.js";
import type { TrimStartArgumentsType } from "./trim-start.type.js";

/**
 * Trims graphemes from the start of `text`.
 *
 * The call takes the bare text or one arguments object. With no
 * `characters`, Unicode whitespace is removed. Otherwise each grapheme of
 * `characters` is trimmed. The end is left as it is. Nothing throws and no
 * input is mutated.
 *
 * @decision `characters` is matched one grapheme at a time, so `"\n"` does not trim a `\r\n` line end.
 * @example
 * trimStart("  hello  ") // "hello  "
 * trimStart({ text: "xxhello", characters: "x" }) // "hello"
 * trimStart("") // ""
 * @see {@link trim} Trims graphemes from both ends.
 * @see {@link trimEnd} Trims graphemes from the end.
 */
export function trimStart(input: string | TrimStartArgumentsType): string {
    const { text, characters } =
        readTextArguments<TrimStartArgumentsType>(input);

    return trimUnits(text, characters, true, false);
}
