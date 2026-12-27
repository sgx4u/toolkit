import { countUtf8Bytes } from "../utils/utf8.util.js";

/**
 * Returns the UTF-8 byte length of `text`.
 *
 * Empty text is `0`. A lone surrogate counts as the three bytes of the
 * replacement character. Nothing throws and no input is mutated.
 *
 * @example
 * countBytes("é") // 2
 * countBytes("a") // 1
 * countBytes("😀") // 4
 * @see {@link truncateToBytes} Shortens text to a UTF-8 byte budget.
 * @see {@link getStringLength} Counts the units of text.
 * @see {@link countSmsSegments} Counts the SMS parts a text is sent as.
 */
export function countBytes(text: string): number {
    return countUtf8Bytes(text);
}
