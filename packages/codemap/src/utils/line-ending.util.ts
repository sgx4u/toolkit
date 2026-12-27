/** The line ending a text already uses: `\r\n` when it has one, else `\n`. */
export function detectLineEnding(text: string): "\r\n" | "\n" {
    return text.includes("\r\n") ? "\r\n" : "\n";
}

/** Writes text that uses `\n` with another line ending. */
export function withLineEnding(
    text: string,
    lineEnding: "\r\n" | "\n",
): string {
    return lineEnding === "\n" ? text : text.replaceAll("\n", lineEnding);
}

/**
 * Turns `\r\n` into `\n`, so a file checked out with CRLF compares equal to the
 * text the tool writes.
 */
export function toLf(text: string): string {
    return text.replaceAll("\r\n", "\n");
}
