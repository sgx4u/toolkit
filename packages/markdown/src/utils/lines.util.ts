/**
 * Splits text into lines that keep their own break, so joining them gives
 * the text back.
 *
 * A line break is `\n`, `\r\n` or `\r`. A break at the end adds no empty
 * line, and an empty string has no line.
 *
 * @example
 * splitLinesKeepingBreaks("a\nb\r\n") // ["a\n", "b\r\n"]
 */
export function splitLinesKeepingBreaks(text: string): string[] {
    return text.match(/[^\r\n]*(?:\r\n|\n|\r)|[^\r\n]+/gu) ?? [];
}

/**
 * A line of text without the white space at its ends. A `\` that stood before
 * white space is doubled, since at the end of a line it would be a hard break.
 *
 * @example
 * trimTextLine(" C:\\temp\\ ") // "C:\\temp\\\\"
 */
export function trimTextLine(line: string): string {
    const trimmed = line.trim();
    let count = 0;
    while (trimmed.charAt(trimmed.length - 1 - count) === "\\") count += 1;

    return count % 2 === 1 && !line.endsWith("\\") ? `${trimmed}\\` : trimmed;
}
