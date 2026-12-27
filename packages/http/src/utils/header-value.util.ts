/**
 * Writes a text as a header holds it: its UTF-8 bytes, one character for
 * each. `EventSource` sends `Last-Event-ID` this way, and a server reads it
 * back this way.
 *
 * @example
 * toHeaderValue("é") // "\u00c3\u00a9"
 */
export function toHeaderValue(text: string): string {
    const bytes = new TextEncoder().encode(text);

    return Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
}
