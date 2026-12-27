/**
 * Writes `value` as text. A value whose `toString` throws becomes
 * `"undefined"`.
 *
 * @example
 * safeString(1) // "1"
 */
export function safeString(value: unknown): string {
    try {
        return String(value);
    } catch {
        return "undefined";
    }
}
