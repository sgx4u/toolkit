import { removeCommonIndent } from "../utils/lines.util.js";

/**
 * Removes the common leading indent and one leading and trailing newline.
 *
 * A last line of only spaces or tabs counts as the trailing newline. Blank
 * lines do not affect the common indent and become empty. A line ends at
 * `\n`, `\r\n` or `\r`, and keeps that ending. This is the plain-string
 * form. Nothing throws and no input is mutated.
 *
 * @example
 * dedent("\n  a\n    b\n") // "a\n  b"
 * dedent("  a\n  b") // "a\nb"
 * @see {@link stripIndent} Removes the common indent and keeps edge newlines.
 * @see {@link indent} Prefixes every non-empty line.
 */
export function dedent(text: string): string {
    const inner = text
        .replace(/^(?:\r\n?|\n)/u, "")
        .replace(/(?:\r\n?|\n)[ \t]*$/u, "");

    return removeCommonIndent(inner, false);
}
