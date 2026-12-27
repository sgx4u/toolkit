import { readTextArguments } from "../utils/arguments.util.js";
import {
    createCsvReader,
    createCsvRecord,
    readCsvDelimiter,
} from "../utils/csv.util.js";
import type { ParseCsvArgumentsType } from "./parse-csv.type.js";

/**
 * Reads CSV by RFC 4180.
 *
 * Quoted fields may hold the delimiter, doubled quotes and line breaks.
 * Records may end with CRLF, LF or CR. One leading BOM is ignored. A final
 * line break does not add an extra row, and a blank line is a row with one
 * empty field, or no row with `skipBlankLines: true`. An unclosed quote takes
 * the rest of the text as that field, and text between a closing quote and the
 * next delimiter stays in the field.
 *
 * With `header: true`, the first row names the fields: a later duplicate
 * header wins, a short row fills missing fields with `""`, and extra fields
 * are dropped. A blank line gives no record when there are two headers or
 * more; with `keepBlankRows: true` it gives a record of empty values, so the
 * record at index `i` is row `i + 2` of the file, the header being row 1. A
 * row is not always one line, because a quoted field may hold line breaks. A
 * header `"__proto__"` is a normal key. Empty text returns `[]`.
 * Nothing throws and no input is mutated.
 *
 * The call takes the bare text or one arguments object.
 *
 * @example
 * parseCsv("a,b\nc,d") // [["a", "b"], ["c", "d"]]
 * parseCsv({ text: "name,city\nAda,London", header: true })
 * // [{ name: "Ada", city: "London" }]
 * parseCsv({ text: "a,b\n\n1,2\n", header: true, keepBlankRows: true })
 * // [{ a: "", b: "" }, { a: "1", b: "2" }]
 * parseCsv({ text: "a,b\n\nc,d", skipBlankLines: true }) // [["a", "b"], ["c", "d"]]
 * parseCsv('"a,b",c') // [["a,b", "c"]]
 * @see {@link escapeCsv} Quotes one CSV field.
 * @see {@link formatCsv} Writes CSV that this function can read back.
 * @see {@link createCsvParseStream} Reads a file too large for memory.
 * @see {@link detectDelimiter} Guesses the delimiter of a file.
 * @see {@link findCsvProblems} Lists what is wrong in a file.
 * @see {@link matchCsvHeader} Matches the header to the columns expected.
 * @see {@link castCsvValues} Turns the text of records into values.
 */
export function parseCsv(text: string): string[][];
export function parseCsv(
    arguments_: ParseCsvArgumentsType & { header: true },
): Record<string, string>[];
export function parseCsv(
    arguments_: ParseCsvArgumentsType & { header?: false },
): string[][];
export function parseCsv(
    arguments_: ParseCsvArgumentsType,
): string[][] | Record<string, string>[];
export function parseCsv(
    input: string | ParseCsvArgumentsType,
): string[][] | Record<string, string>[] {
    const {
        text,
        delimiter: delimiterInput = ",",
        header = false,
        keepBlankRows = false,
        skipBlankLines = false,
    } = readTextArguments<ParseCsvArgumentsType>(input);
    const rows = readCsvRows(
        text,
        readCsvDelimiter(delimiterInput),
        skipBlankLines,
    );
    if (!header) return rows;

    return rowsToRecords(rows, keepBlankRows);
}

/** Rows of fields. */
function readCsvRows(
    text: string,
    delimiter: string,
    skipBlankLines: boolean,
): string[][] {
    const rows: string[][] = [];
    const reader = createCsvReader({
        delimiter,
        onRow: (row, _line, isBlank) => {
            if (!isBlank || !skipBlankLines) rows.push(row);
        },
    });
    reader.write(text);
    reader.end();

    return rows;
}

/** Header records. */
function rowsToRecords(
    rows: readonly string[][],
    keepBlankRows: boolean,
): Record<string, string>[] {
    const records: Record<string, string>[] = [];
    for (let index = 1; index < rows.length; index += 1) {
        const record = createCsvRecord(
            rows[0] as string[],
            rows[index] as string[],
            keepBlankRows,
        );
        if (record !== undefined) records.push(record);
    }

    return records;
}
