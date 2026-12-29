import type {
    CsvFieldValueType,
    CsvRecordType,
} from "../format-csv/format-csv.type.js";
import {
    formatCsvLine,
    listCsvValues,
    protectByteOrderMark,
} from "../utils/csv-format.util.js";
import { readCsvDelimiter } from "../utils/csv.util.js";
import type { CreateCsvFormatStreamArgumentsType } from "./create-csv-format-stream.type.js";

/**
 * Creates a `TransformStream` from rows or records to CSV text, for a file
 * too large for memory.
 *
 * Each chunk that goes in is one row of fields or one record, and values are
 * written as `formatCsv` writes them. Records get a header first: `columns`
 * when given, otherwise the keys of the first record. A key that is not in
 * the header is not written, so pass `columns` when records differ. With
 * `columns` and no input, only the header is written. Nothing throws.
 *
 * @example
 * const csv = new ReadableStream({
 *     start(controller) {
 *         controller.enqueue({ name: "Ada", city: "London" });
 *         controller.close();
 *     },
 * }).pipeThrough(createCsvFormatStream()).pipeThrough(new TextEncoderStream());
 * await new Response(csv).text() // "name,city\r\nAda,London\r\n"
 * @see {@link formatCsv} Writes rows that are in memory.
 * @see {@link createCsvParseStream} Reads rows as they come.
 */
export function createCsvFormatStream({
    delimiter = ",",
    columns,
    lineEnding = "\r\n",
    guardFormulas = false,
}: CreateCsvFormatStreamArgumentsType = {}): TransformStream<
    readonly CsvFieldValueType[] | CsvRecordType,
    string
> {
    const options = {
        delimiter: readCsvDelimiter(delimiter),
        lineEnding,
        guardFormulas,
    };
    let header: readonly string[] | undefined;
    let isAtStart = true;

    return new TransformStream({
        transform(row, controller) {
            let text = "";
            if (!isRecord(row)) {
                text = formatCsvLine(row, options);
            } else {
                if (header === undefined) {
                    header = columns ?? Object.keys(row);
                    text = formatCsvLine(header, options);
                }

                text += formatCsvLine(listCsvValues(row, header), options);
            }

            controller.enqueue(
                isAtStart ? protectByteOrderMark(text, options) : text,
            );
            isAtStart = false;
        },
        flush(controller) {
            if (isAtStart && columns !== undefined) {
                controller.enqueue(
                    protectByteOrderMark(
                        formatCsvLine(columns, options),
                        options,
                    ),
                );
            }
        },
    });
}

/** Whether the chunk is a record and not a row of fields. */
function isRecord(
    row: readonly CsvFieldValueType[] | CsvRecordType,
): row is CsvRecordType {
    return !Array.isArray(row);
}
