import type { SpreadsheetValueType } from "../types/spreadsheet.type.js";
import { assertLimit } from "../utils/arguments.util.js";
import type { ConvertRowsToRecordsArgumentsType } from "./convert-rows-to-records.type.js";

/**
 * Turns rows into one record per row, keyed by the texts of a header row.
 *
 * A header cell becomes trimmed text, a number or a boolean as JavaScript
 * writes it and a date in ISO 8601. A column whose header is empty is left out,
 * and of two columns with one header the later one wins. `__proto__` is an
 * ordinary key. A cell that a row does not have is `null`, and a row with
 * nothing but `null` and `""` in the columns of the header is blank. A blank
 * row is skipped, or with `keepBlankRows` gives a record of `null` values, so
 * that record `i` is always `rows[headerIndex + 1 + i]`, which in a sheet is
 * row `headerIndex + 2 + i`. A `headerIndex` past the last row gives an empty
 * list. The values are not copied or converted.
 *
 * Every record has every key, so a long header over many rows with few values
 * takes far more memory than the rows do: an upload of a few hundred kilobytes
 * can ask for hundreds of millions of values. `maximumCells` stops that, and
 * counts the records times their keys, the `null` ones and the kept blank rows
 * too.
 *
 * To match the headers to the fields of an import, `matchCsvHeader` works on a
 * header row.
 *
 * @returns One record per row below the header.
 * @throws {@link RangeError} When `headerIndex` is negative or not a whole
 * number, when `maximumCells` is neither a positive integer nor `Infinity`, or
 * when the records would hold more than `maximumCells` values.
 *
 * @example
 * convertRowsToRecords({
 *     rows: [["Name", "Age"], ["Ada", 36], [], ["Bo"]],
 * });
 * // [{ Name: "Ada", Age: 36 }, { Name: "Bo", Age: null }]
 *
 * @example
 * convertRowsToRecords({ rows: [["Report"], ["Id"], [7]], headerIndex: 1 });
 * // [{ Id: 7 }]
 *
 * @example
 * convertRowsToRecords({
 *     rows: [["Name"], ["Ada"], [], ["Bo"]],
 *     keepBlankRows: true,
 * });
 * // [{ Name: "Ada" }, { Name: null }, { Name: "Bo" }]
 *
 * @see {@link readSpreadsheet} Gives the rows of a file.
 * @see {@link formatCellReference} Names the cell of a wrong value.
 */
export function convertRowsToRecords({
    rows,
    headerIndex = 0,
    maximumCells = 10_000_000,
    keepBlankRows = false,
}: ConvertRowsToRecordsArgumentsType): Record<string, SpreadsheetValueType>[] {
    if (!Number.isInteger(headerIndex) || headerIndex < 0) {
        throw new RangeError(
            `convertRowsToRecords: headerIndex must be a whole number from 0, received ${headerIndex}`,
        );
    }

    assertLimit("convertRowsToRecords: maximumCells", maximumCells);
    // A Map keeps the place of the first of two equal headers and the column
    // of the last.
    const columns = new Map<string, number>();
    for (const [index, value] of (rows[headerIndex] ?? []).entries()) {
        const name = toHeader(value);
        if (name !== "") columns.set(name, index);
    }

    const header = [...columns];
    const keyed = new Set(columns.values());

    const records: Record<string, SpreadsheetValueType>[] = [];
    for (let index = headerIndex + 1; index < rows.length; index += 1) {
        const row = rows[index] ?? [];
        // Looks at the cells of the row only, so that blank rows under a long
        // header cost nothing.
        const hasValue = row.some(
            (value, column) =>
                value !== null && value !== "" && keyed.has(column),
        );
        if (!hasValue && !keepBlankRows) continue;
        if ((records.length + 1) * header.length > maximumCells) {
            throw new RangeError(
                `convertRowsToRecords: rows must be at most ${maximumCells} values as records (maximumCells), received more`,
            );
        }

        // `fromEntries` defines own keys, `__proto__` among them.
        records.push(
            Object.fromEntries(
                header.map(([name, column]) => [
                    name,
                    hasValue ? (row[column] ?? null) : null,
                ]),
            ),
        );
    }

    return records;
}

/** A header cell as the text of a key. */
function toHeader(value: SpreadsheetValueType): string {
    if (value === null) return "";
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString();
    }

    return String(value).trim();
}
