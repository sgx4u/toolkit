/** The first character of an indent of four columns or more. */
const codeIndentExpression = /(?<![^\r\n])(?:\t| (?= {0,2}\t| {3}))/g;

/**
 * Escapes ASCII punctuation so CommonMark renders the text literally.
 *
 * Each of `` !"#$%&'()*+,-./:;<=>?@[\]^_`{|}~ `` is prefixed with a
 * backslash. Letters, digits and whitespace are copied, except that a line
 * whose leading spaces and tabs reach 4 columns (a tab counts to the next
 * multiple of 4) would become an indented code block, so its first leading
 * space is written as `&#32;` or its first leading tab as `&#9;`. Every
 * line is checked. Nothing throws and no input is mutated.
 *
 * @example
 * escapeMarkdown("*hi*") // "\\*hi\\*"
 * escapeMarkdown("a_b") // "a\\_b"
 * escapeMarkdown("    code") // "&#32;   code"
 * @see {@link stripMarkdown} Returns the plain text of a Markdown document.
 * @see {@link formatCodeBlock} Writes code, which needs no escaping.
 */
export function escapeMarkdown(text: string): string {
    return text
        .replace(/[!-/:-@[-`{-~]/g, "\\$&")
        .replace(codeIndentExpression, (first) =>
            first === "\t" ? "&#9;" : "&#32;",
        );
}
