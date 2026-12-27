import { readTextArguments } from "../utils/arguments.util.js";
import { trimUnits } from "../utils/trim.util.js";
import type { TrimArgumentsType } from "./trim.type.js";

/**
 * Trims graphemes from both ends of `text`.
 *
 * The call takes the bare text or one arguments object. With no
 * `characters`, Unicode whitespace is removed, including a `\r\n` grapheme.
 * Otherwise each grapheme of `characters` is trimmed. A combining mark stays
 * with its letter, so trimming `"x"` does not split `e\u0301`. Nothing
 * throws and no input is mutated.
 *
 * @decision `characters` is matched one grapheme at a time, so `"\n"` does not trim a `\r\n` line end.
 * @example
 * trim("  hello  ") // "hello"
 * trim({ text: "xxhelloxx", characters: "x" }) // "hello"
 * trim("\u00A0a\u00A0") // "a"
 * @see {@link trimStart} Trims graphemes from the start.
 * @see {@link trimEnd} Trims graphemes from the end.
 */
export function trim(input: string | TrimArgumentsType): string {
    const { text, characters } = readTextArguments<TrimArgumentsType>(input);

    return trimUnits(text, characters, true, true);
}
