import { scanCode } from "../utils/scan-code.util.js";
import type {
    CodeTokenType,
    HighlightCodeArgumentsType,
} from "./tokenize-code.type.js";

/**
 * Splits code into coloured pieces, line by line.
 *
 * Use it to draw code yourself: with React, with line numbers, or in a diff
 * view. For HTML, use `highlightCode`.
 *
 * There is one list for each line, without its `\n` or `\r\n`, and an empty
 * line gives an empty list. The texts of a line join to that line. A comment
 * or a string over several lines gives a piece on each of them. Code that is
 * cut off, such as a reply that is still being written, is read as far as it
 * goes, and a language that is not listed gives plain pieces.
 *
 * The colours come from the shape of the text and not from a full parser, so
 * a rare construct can get another type than the language gives it.
 *
 * @returns The pieces of each line, in order.
 * @example
 * tokenizeCode({ code: "let a;\n// b", language: "js" })
 * // [
 * //     [{ type: "keyword", text: "let" }, { type: "plain", text: " a;" }],
 * //     [{ type: "comment", text: "// b" }],
 * // ]
 * @see {@link highlightCode} Writes the pieces as HTML.
 */
export function tokenizeCode({
    code,
    language,
}: HighlightCodeArgumentsType): CodeTokenType[][] {
    let line: CodeTokenType[] = [];
    const lines = [line];
    let start = 0;
    for (const { type, end } of scanCode(code, language)) {
        while (start < end) {
            const lineBreak = code.indexOf("\n", start);
            const isLast = lineBreak < 0 || lineBreak >= end;
            const stop = isLast ? end : lineBreak;
            const text = code.slice(start, stop);
            if (text) line.push({ type, text });
            if (!isLast) {
                removeCarriageReturn(line);
                line = [];
                lines.push(line);
            }

            start = isLast ? end : lineBreak + 1;
        }
    }

    return lines;
}

/** Takes the `\r` of a `\r\n` off the end of a line. */
function removeCarriageReturn(line: CodeTokenType[]): void {
    const last = line.at(-1);
    if (!last?.text.endsWith("\r")) return;
    last.text = last.text.slice(0, -1);
    if (!last.text) line.pop();
}
