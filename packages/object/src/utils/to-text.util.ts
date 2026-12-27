/** Returns the text of a value, also of one that `String` cannot convert. */
export function toText(value: unknown): string {
    try {
        return String(value);
    } catch {
        return Object.prototype.toString.call(value);
    }
}
