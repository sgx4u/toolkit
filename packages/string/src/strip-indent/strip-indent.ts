import { removeCommonIndent } from "../utils/lines.util.js";

/**
 * Removes the common indent and keeps a first line that has no indent.
 *
 * Unlike `dedent`, this does not drop a leading or trailing newline. Blank
 * lines become empty. A line ends at `\n`, `\r\n` or `\r`, and keeps that
 * ending. Nothing throws and no input is mutated.
 *
 * @example
 * stripIndent("a\n  b") // "a\nb"
 * stripIndent("\n  a\n") // "\na\n"
 * @see {@link dedent} Also drops one leading and trailing newline.
 * @see {@link indent} Prefixes every non-empty line.
 */
export function stripIndent(text: string): string {
    return removeCommonIndent(text, true);
}
