import { splitAnsiParts } from "../utils/ansi.util.js";

/**
 * Removes ANSI escape sequences from text.
 *
 * CSI sequences, command strings such as OSC and DCS, and the short ESC
 * sequences are removed. An ESC that starts no sequence is dropped. This
 * is a display helper, not a security filter. Nothing throws and no input
 * is mutated.
 *
 * @example
 * stripAnsi("\u001B[31mred\u001B[0m") // "red"
 * stripAnsi("plain") // "plain"
 * @see {@link splitByAnsiStyles} Keeps the colors and styles with the text.
 * @see {@link wrapText} Wraps text and gives those sequences no width.
 */
export function stripAnsi(text: string): string {
    return splitAnsiParts(text)
        .filter((part) => !part.isEscape)
        .map((part) => part.text.replaceAll("\u001B", ""))
        .join("");
}
