import { isLogfmtSpace, readLogfmtQuoted } from "../utils/logfmt.util.js";

/**
 * Reads one logfmt line as a record of keys to values.
 *
 * `key=value` and `key="quoted \" value"` are read. Quoted values decode
 * `\"`, `\\`, `\n`, `\t` and `\r`; any other escape keeps the character
 * after the backslash, as `logfmt.parse` does. `\n`, `\t` and `\r` follow
 * go-logfmt, because `logfmt.parse` drops the backslash and keeps `n`,
 * `t` or `r`. `key=` and `key=""` both give `""`. A bare `key` gives
 * `true`. `true` and `false` stay strings, unlike `logfmt.parse`. A later
 * duplicate key wins. One trailing `\n`, `\r\n` or `\r` is ignored. A
 * line ending in the middle of the text stays in an unquoted value. The
 * result has a null prototype, so a key such as `__proto__` is safe.
 * Empty text returns `{}`. Nothing throws and no input is mutated.
 *
 * @returns A record of keys to string values or `true`.
 * @example
 * parseLogfmt("level=info msg=ok") // { level: "info", msg: "ok" }
 * parseLogfmt('user="Ada Lovelace" admin')
 * // { user: "Ada Lovelace", admin: true }
 * parseLogfmt("key=") // { key: "" }
 * @see {@link formatLogfmt} Writes a record this function can read back.
 * @see {@link parseDotenv} Reads a `.env` file of `KEY=value` lines.
 */
export function parseLogfmt(line: string): Record<string, string | true> {
    const text = stripTrailingLineEnding(line);
    const values: Record<string, string | true> = Object.create(null) as Record<
        string,
        string | true
    >;
    let index = 0;
    while (index < text.length) {
        while (index < text.length && isLogfmtSpace(text.charAt(index))) {
            index += 1;
        }

        if (index >= text.length) break;

        const keyStart = index;
        while (
            index < text.length &&
            !isLogfmtSpace(text.charAt(index)) &&
            text.charAt(index) !== "="
        ) {
            index += 1;
        }

        const key = text.slice(keyStart, index);
        if (key.length === 0) {
            index += 1;
            continue;
        }

        if (text.charAt(index) !== "=") {
            values[key] = true;
            continue;
        }

        index += 1;
        if (text.charAt(index) === '"') {
            const quoted = readLogfmtQuoted(text, index);
            values[key] = quoted.value;
            index = quoted.next;
            continue;
        }

        const valueStart = index;
        while (index < text.length && !isLogfmtSpace(text.charAt(index))) {
            index += 1;
        }

        values[key] = text.slice(valueStart, index);
    }

    return values;
}

/** Drops one trailing `\n`, `\r\n` or `\r`. */
function stripTrailingLineEnding(line: string): string {
    if (line.endsWith("\r\n")) return line.slice(0, -2);
    if (line.endsWith("\n") || line.endsWith("\r")) return line.slice(0, -1);

    return line;
}
