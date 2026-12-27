import { splitLines } from "../split-lines/split-lines.js";
import type { CountLinesArgumentsType } from "./count-lines.type.js";

/**
 * Counts lines with the same split as `splitLines`.
 *
 * The call takes the text itself or one arguments object. An empty string
 * is one line. With `omitEmpty`, empty lines are not counted. Nothing
 * throws and no input is mutated.
 *
 * @example
 * countLines("a\nb") // 2
 * countLines({ text: "a\n\nb", omitEmpty: true }) // 2
 * countLines("") // 1
 * @see {@link splitLines} Returns the lines this function counts.
 */
export function countLines(input: string | CountLinesArgumentsType): number {
    return splitLines(input).length;
}
