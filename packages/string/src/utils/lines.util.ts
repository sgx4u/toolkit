/**
 * Splits text on `\n`, `\r\n` and `\r`.
 *
 * Only those three are line breaks. A break at the end makes a last empty
 * line, and an empty string is one empty line. The separators are not kept.
 *
 * @example
 * splitLineTexts("a\nb\r\nc") // ["a", "b", "c"]
 */
export function splitLineTexts(text: string): string[] {
    return text.split(/\r\n|\n|\r/u);
}

/**
 * The line-break sequences of `text`, in order, so a rewrite can keep each
 * original ending.
 *
 * @example
 * readLineBreaks("a\r\nb\nc") // ["\r\n", "\n"]
 */
export function readLineBreaks(text: string): string[] {
    return text.match(/\r\n|\n|\r/gu) ?? [];
}

/**
 * Joins rewritten lines with the original breaks between them.
 *
 * @example
 * joinLinesWithBreaks(["a", "b"], ["\n"]) // "a\nb"
 */
export function joinLinesWithBreaks(
    lines: readonly string[],
    breaks: readonly string[],
): string {
    let result = "";
    for (let index = 0; index < lines.length; index += 1) {
        result += lines[index] ?? "";
        result += breaks[index] ?? "";
    }

    return result;
}

/**
 * Removes the shared leading spaces and tabs of the non-empty lines.
 *
 * Blank lines do not affect the common indent and become empty. A line
 * keeps its original ending. When `keepUnindentedFirstLine` is true, a first
 * line with no indent is left as it is and does not set the common indent
 * to empty.
 */
export function removeCommonIndent(
    text: string,
    keepUnindentedFirstLine: boolean,
): string {
    const lines = splitLineTexts(text);
    const keepsFirstLine =
        keepUnindentedFirstLine && readLeadingIndent(lines[0]!) === "";
    let common: string | undefined;
    for (const [index, line] of lines.entries()) {
        if (line.trim() === "" || (index === 0 && keepsFirstLine)) continue;

        const indent = readLeadingIndent(line);
        common ??= indent;
        let shared = 0;
        while (shared < common.length && indent[shared] === common[shared]) {
            shared += 1;
        }

        common = common.slice(0, shared);
    }

    const width = common?.length ?? 0;
    const stripped = lines.map((line, index) => {
        if (line.trim() === "") return "";

        return index === 0 && keepsFirstLine ? line : line.slice(width);
    });

    return joinLinesWithBreaks(stripped, readLineBreaks(text));
}

/** The leading spaces and tabs of one line. */
function readLeadingIndent(line: string): string {
    return /^[ \t]*/u.exec(line)![0];
}
