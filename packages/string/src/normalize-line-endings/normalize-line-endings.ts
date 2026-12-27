import { readTextArguments } from "../utils/arguments.util.js";
import type { NormalizeLineEndingsArgumentsType } from "./normalize-line-endings.type.js";

/**
 * Rewrites every line ending to one chosen sequence.
 *
 * The call takes the text itself or one arguments object. `\n`, `\r\n` and
 * `\r` are the line breaks, the same three `splitLines` uses. Each of them
 * becomes `lineEnding`, which is `"\n"` by default. Other characters stay.
 * Nothing throws and no input is mutated.
 *
 * @example
 * normalizeLineEndings("a\r\nb\rc") // "a\nb\nc"
 * normalizeLineEndings({ text: "a\nb", lineEnding: "\r\n" }) // "a\r\nb"
 * @see {@link splitLines} Splits on the same three line breaks.
 * @see {@link countLines} Counts the lines of that split.
 */
export function normalizeLineEndings(
    input: string | NormalizeLineEndingsArgumentsType,
): string {
    const { text, lineEnding = "\n" } =
        readTextArguments<NormalizeLineEndingsArgumentsType>(input);

    return text.replace(/\r\n?|\n/g, () => lineEnding);
}
