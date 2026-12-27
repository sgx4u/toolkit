import { readTextArguments } from "../utils/arguments.util.js";
import { splitLineTexts } from "../utils/lines.util.js";
import type { SplitLinesArgumentsType } from "./split-lines.type.js";

/**
 * Splits text on `\n`, `\r\n` and `\r`.
 *
 * The call takes the text itself or one arguments object. Only those three
 * are line breaks. A break at the end makes a last empty line, and an empty
 * string is one empty line. The separators are not kept. With `omitEmpty`,
 * lines whose length is 0 are dropped and a line of spaces is kept. The
 * result is a separate array. Nothing throws and no input is mutated.
 *
 * @example
 * splitLines("a\nb\r\nc\rd") // ["a", "b", "c", "d"]
 * splitLines({ text: "a\n\nb", omitEmpty: true }) // ["a", "b"]
 * splitLines("") // [""]
 * @see {@link countLines} Counts the lines of the same split.
 * @see {@link unwrapText} Joins wrapped lines back into paragraphs.
 * @see {@link normalizeLineEndings} Rewrites the same line breaks.
 */
export function splitLines(input: string | SplitLinesArgumentsType): string[] {
    const { text, omitEmpty = false } =
        readTextArguments<SplitLinesArgumentsType>(input);
    const lines = splitLineTexts(text);

    return omitEmpty ? lines.filter((line) => line.length > 0) : lines;
}
