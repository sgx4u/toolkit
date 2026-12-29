/**
 * Shared logfmt parse and write helpers for {@link parseLogfmt} and
 * {@link formatLogfmt}.
 */

/** Whether `character` separates logfmt fields. */
export function isLogfmtSpace(character: string): boolean {
    return character === " " || character === "\t";
}

/**
 * Whether `key` can be written so {@link parseLogfmt} reads it back.
 * An empty key, or one that holds a space, `=`, `"` or a line break, is left
 * out.
 */
export function isLogfmtKey(key: string): boolean {
    return /^[^ \t\r\n="]+$/.test(key);
}

/** Writes `value` as a logfmt field value, quoting and escaping as needed. */
export function formatLogfmtValue(value: string): string {
    // eslint-disable-next-line no-control-regex
    if (value !== "" && !/[\u0000- "=\\\u007F]/.test(value)) return value;

    const escaped = value
        .replaceAll("\\", "\\\\")
        .replaceAll('"', '\\"')
        .replaceAll("\n", "\\n")
        .replaceAll("\t", "\\t")
        .replaceAll("\r", "\\r");

    return `"${escaped}"`;
}

/**
 * Reads a quoted logfmt value that starts at `start` (the opening quote).
 * Unknown escapes keep the character after the backslash, matching
 * `logfmt.parse`. `\n`, `\t` and `\r` are decoded, which `logfmt.parse`
 * does not do and go-logfmt does.
 */
export function readLogfmtQuoted(
    line: string,
    start: number,
): { value: string; next: number } {
    let value = "";
    let index = start + 1;
    while (index < line.length) {
        const character = line.charAt(index);
        if (character === '"') return { value, next: index + 1 };
        if (character === "\\" && index + 1 < line.length) {
            const escaped = line.charAt(index + 1);
            if (escaped === "n") value += "\n";
            else if (escaped === "t") value += "\t";
            else if (escaped === "r") value += "\r";
            else value += escaped;

            index += 2;
            continue;
        }

        value += character;
        index += 1;
    }

    return { value, next: line.length };
}
