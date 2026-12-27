/**
 * Percent-decodes `text`, and leaves an escape that is not valid as it is.
 *
 * @example
 * safeDecode("a%20b%zz") // "a b%zz"
 */
export function safeDecode(text: string): string {
    return text.replace(/(?:%[0-9A-Fa-f]{2})+/g, (escapes) => {
        try {
            return decodeURIComponent(escapes);
        } catch {
            return escapes;
        }
    });
}
