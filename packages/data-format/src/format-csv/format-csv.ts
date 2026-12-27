import {
    formatCsvLine,
    listCsvValues,
    protectByteOrderMark,
} from "../utils/csv-format.util.js";
import { readCsvDelimiter } from "../utils/csv.util.js";
import { listRecordKeys } from "../utils/record-keys.util.js";
import type {
    CsvFieldValueType,
    CsvRecordType,
    FormatCsvArgumentsType,
} from "./format-csv.type.js";

/**
 * Writes CSV by RFC 4180, matching `parseCsv`.
 *
 * Rows of fields and records are both accepted, and reading the result back
 * gives the same data as text: the number `1` comes back as `"1"`. Records
 * write a header first: `columns` when given, otherwise the union of keys in
 * first-seen order. A missing key writes an empty field. Each row ends with
 * `lineEnding`, including a row of one empty field, which is a blank line. A
 * row without a field is a blank line too, and is read back as one empty field.
 * A string is written as it is. A number is written with `String`. `true` and
 * `false` are written as those words. `null` and `undefined` write an empty
 * field. With `guardFormulas`, a text that starts with `=`, `+`, `-`, `@`, one
 * of their full-width forms `＝`, `＋`, `－` and `＠`, a tab or a line break is
 * prefixed with `'`, column names included; a number such as `-5` stays a
 * number. An empty `rows` list writes only the header when `columns` is given,
 * and otherwise returns `""`. Nothing throws and no input is mutated.
 *
 * @example
 * formatCsv({ rows: [["a", "b"], ["c", "d"]] }) // "a,b\r\nc,d\r\n"
 * formatCsv({ rows: [{ name: "Ada", city: "London" }] })
 * // "name,city\r\nAda,London\r\n"
 * formatCsv({ rows: [[""]] }) // "\r\n"
 * @see {@link parseCsv} Reads CSV text into rows or records.
 * @see {@link escapeCsv} Quotes one CSV field.
 * @see {@link createCsvFormatStream} Writes a file too large for memory.
 */
export function formatCsv({
    rows,
    delimiter: delimiterInput = ",",
    columns,
    lineEnding = "\r\n",
    guardFormulas = false,
}: FormatCsvArgumentsType): string {
    if (rows.length === 0 && columns === undefined) return "";

    const options = {
        delimiter: readCsvDelimiter(delimiterInput),
        lineEnding,
        guardFormulas,
    };
    const table = isRecordRows(rows) ? recordsToRows(rows, columns) : rows;
    const csv = table.map((row) => formatCsvLine(row, options)).join("");

    return protectByteOrderMark(csv, options);
}

/** Whether `rows` holds records. An empty list counts as one. */
function isRecordRows(
    rows: FormatCsvArgumentsType["rows"],
): rows is readonly CsvRecordType[] {
    return !Array.isArray(rows[0]);
}

/** The header, then the values of each record in the order of the header. */
function recordsToRows(
    records: readonly CsvRecordType[],
    columns: readonly string[] | undefined,
): (readonly CsvFieldValueType[])[] {
    const header = columns ?? listRecordKeys(records);
    const rows: (readonly CsvFieldValueType[])[] = [header];
    for (const record of records) rows.push(listCsvValues(record, header));

    return rows;
}
