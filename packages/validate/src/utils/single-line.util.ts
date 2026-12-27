/** Runs of control characters, line breaks among them, and white space. */
const blankRuns = /[\s\p{Cc}]+/gu;

/**
 * Turns each run of white space and control characters into one space and
 * trims the ends, so the text cannot start a new mail header.
 *
 * @example
 * toSingleLine("Hello\r\n there ") // "Hello there"
 */
export function toSingleLine(text: string): string {
    return text.replace(blankRuns, " ").trim();
}
