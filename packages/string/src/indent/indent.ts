import { maximumGeneratedLength } from "../constants/limits.constant.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { toCount } from "../utils/count.util.js";
import {
    joinLinesWithBreaks,
    readLineBreaks,
    splitLineTexts,
} from "../utils/lines.util.js";
import type { IndentArgumentsType } from "./indent.type.js";

/**
 * Prefixes every non-empty line with `character` repeated `count` times.
 *
 * The call takes the text itself or one arguments object. A line ends at `\n`,
 * `\r\n` or `\r`, and keeps that ending. Empty lines stay empty. `NaN` and a
 * negative `count` are `0`. The prefixes added to all lines together are at
 * most 1,000,000 code units, so a large `count` on a text of many lines repeats
 * `character` fewer times. Nothing throws and no input is mutated.
 *
 * @example
 * indent("a\n\nb") // " a\n\n b"
 * indent({ text: "a", count: 2, character: "." }) // "..a"
 * @see {@link dedent} Removes a common leading indent.
 * @see {@link stripIndent} Removes a common indent and keeps edge newlines.
 * @see {@link wrapText} Wraps text and can prefix every line.
 */
export function indent(input: string | IndentArgumentsType): string {
    const {
        text,
        count = 1,
        character = " ",
    } = readTextArguments<IndentArgumentsType>(input);
    const lines = splitLineTexts(text);
    const filledCount = lines.filter((line) => line.length > 0).length;
    const prefix = repeatPrefix(character, toCount(count), filledCount);

    return joinLinesWithBreaks(
        lines.map((line) => (line.length === 0 ? line : prefix + line)),
        readLineBreaks(text),
    );
}

/**
 * Repeats `character` `count` times, with fewer copies when `lineCount`
 * prefixes would pass the generated-length bound.
 */
function repeatPrefix(
    character: string,
    count: number,
    lineCount: number,
): string {
    if (lineCount === 0 || character.length === 0) return "";

    const maximumCopies = Math.floor(
        maximumGeneratedLength / lineCount / character.length,
    );

    return character.repeat(Math.min(count, maximumCopies));
}
