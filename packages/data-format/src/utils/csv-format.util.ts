import { escapeCsv } from "../escape-csv/escape-csv.js";
import type {
    CsvFieldValueType,
    CsvRecordType,
} from "../format-csv/format-csv.type.js";

/** How one CSV row is written. */
export type CsvLineOptionsType = {
    /** A separator that `readCsvDelimiter` returned. */
    delimiter: string;
    /** Written after the row. */
    lineEnding: string;
    /** Whether a text that starts like a formula is prefixed with `'`. */
    guardFormulas: boolean;
};

/**
 * One CSV row with its line ending.
 *
 * @example
 * formatCsvLine(["a", 1, null], { delimiter: ",", lineEnding: "\n", guardFormulas: false }) // "a,1,\n"
 */
export function formatCsvLine(
    values: readonly CsvFieldValueType[],
    { delimiter, lineEnding, guardFormulas }: CsvLineOptionsType,
): string {
    return (
        values
            .map((value) =>
                escapeCsv({
                    text: writeField(value, guardFormulas),
                    delimiter,
                }),
            )
            .join(delimiter) + lineEnding
    );
}

/** The text of one value, with a guarded text that starts like a formula. */
function writeField(value: CsvFieldValueType, guardFormulas: boolean): string {
    if (value === null || value === undefined) return "";
    if (typeof value !== "string") return String(value);

    return guardFormulas && /^[=+\-@\t\r\n＝＋－＠]/u.test(value)
        ? `'${value}`
        : value;
}

/**
 * The values of a record in the order of the header.
 *
 * @example
 * listCsvValues({ b: 2 }, ["a", "b"]) // [undefined, 2]
 */
export function listCsvValues(
    record: CsvRecordType,
    header: readonly string[],
): CsvFieldValueType[] {
    return header.map((key) =>
        Object.hasOwn(record, key) ? record[key] : undefined,
    );
}

/**
 * Quotes the first field of a file that starts with a byte order mark,
 * because a reader drops one at the start unless it is inside quotes.
 *
 * @example
 * protectByteOrderMark("\uFEFFa,b\n", { delimiter: ",", lineEnding: "\n", guardFormulas: false }) // '"\uFEFFa",b\n'
 */
export function protectByteOrderMark(
    csv: string,
    { delimiter, lineEnding }: CsvLineOptionsType,
): string {
    if (!csv.startsWith("\uFEFF")) return csv;

    const ends = [csv.indexOf(delimiter), csv.indexOf(lineEnding)];
    const end = Math.min(...ends.filter((index) => index !== -1));

    return `"${csv.slice(0, end)}"${csv.slice(end)}`;
}
