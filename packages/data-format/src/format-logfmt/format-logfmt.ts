import { formatLogfmtValue, isLogfmtKey } from "../utils/logfmt.util.js";
import type { FormatLogfmtRecordType } from "./format-logfmt.type.js";

/**
 * Writes a record as one logfmt line.
 *
 * Keys are written in the order of the record. `undefined` is left out.
 * `null` is written as `key=`, which {@link parseLogfmt} reads as `""`.
 * `true` is written as a bare key, which {@link parseLogfmt} reads as
 * `true`. `false` is written as `key=false`. A number is written with
 * `String`. A string that is empty or holds a space, `=`, `"`, `\` or a
 * control character is quoted, and `\"`, `\\`, `\n`, `\t` and `\r` are
 * escaped so `parseLogfmt(formatLogfmt(record))` gives every string value
 * back. A key that is empty, or that holds a space, `=` or `"`, is left
 * out. An empty record returns `""`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * formatLogfmt({ level: "info", msg: "ok" }) // "level=info msg=ok"
 * formatLogfmt({ user: "Ada Lovelace", admin: true })
 * // 'user="Ada Lovelace" admin'
 * formatLogfmt({ note: "" }) // 'note=""'
 * @see {@link parseLogfmt} Reads the line this function writes.
 * @see {@link formatDotenv} Writes a record as `.env` text.
 */
export function formatLogfmt(record: FormatLogfmtRecordType): string {
    const fields: string[] = [];
    for (const key of Object.keys(record)) {
        if (!isLogfmtKey(key)) continue;
        const value = record[key];
        if (value === undefined) continue;
        if (value === true) {
            fields.push(key);
            continue;
        }
        if (value === null) {
            fields.push(`${key}=`);
            continue;
        }

        fields.push(`${key}=${formatLogfmtValue(String(value))}`);
    }

    return fields.join(" ");
}
