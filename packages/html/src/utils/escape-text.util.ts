import { escapeHtml } from "../escape-html/escape-html.js";

/**
 * Escapes a text or an attribute value of a tree to be written. A raw carriage
 * return would be read back as `\n`, so it is written as a reference.
 *
 * @example
 * escapeTreeText("a\r<b>") // "a&#13;&lt;b&gt;"
 */
export function escapeTreeText(text: string): string {
    return escapeHtml(text).replaceAll("\r", "&#13;");
}
