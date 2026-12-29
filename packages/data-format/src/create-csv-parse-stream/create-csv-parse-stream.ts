import {
    createCsvReader,
    createCsvRecord,
    readCsvDelimiter,
} from "../utils/csv.util.js";
import type { CsvReaderType } from "../utils/csv.util.js";
import type { CreateCsvParseStreamArgumentsType } from "./create-csv-parse-stream.type.js";

/**
 * Creates a `TransformStream` from CSV text to one row at a time, for a file
 * too large for memory.
 *
 * The rows are those `parseCsv` gives for the whole text, however it is cut
 * into chunks: a chunk may end inside a quoted field, between `\r` and `\n`
 * or inside a character. Give it text, such as the output of a
 * `TextDecoderStream`, which keeps the bytes of one character together. With
 * `header: true`, each row after the first comes out as a record, except a
 * blank line under two names or more, which `keepBlankRows: true` keeps. With
 * `skipBlankLines: true` a blank line gives nothing at all. Only the row being
 * read is held, so a quote that is never closed holds the rest of the file.
 * Nothing throws.
 *
 * @example
 * const rows = new ReadableStream({
 *     start(controller) {
 *         controller.enqueue('name,city\nAda,"Lon');
 *         controller.enqueue('don"\n');
 *         controller.close();
 *     },
 * }).pipeThrough(createCsvParseStream({ header: true }));
 * await new Response(rows.pipeThrough(new TransformStream({
 *     transform: (row, out) => out.enqueue(new TextEncoder().encode(JSON.stringify(row))),
 * }))).text() // '{"name":"Ada","city":"London"}'
 * @see {@link parseCsv} Reads text that is in memory.
 * @see {@link createCsvFormatStream} Writes rows as they come.
 */
export function createCsvParseStream(
    arguments_?: CreateCsvParseStreamArgumentsType & { header?: false },
): TransformStream<string, string[]>;
export function createCsvParseStream(
    arguments_: CreateCsvParseStreamArgumentsType & { header: true },
): TransformStream<string, Record<string, string>>;
export function createCsvParseStream(
    arguments_?: CreateCsvParseStreamArgumentsType,
): TransformStream<string, string[] | Record<string, string>>;
export function createCsvParseStream({
    delimiter = ",",
    header = false,
    keepBlankRows = false,
    skipBlankLines = false,
}: CreateCsvParseStreamArgumentsType = {}): TransformStream<
    string,
    string[] | Record<string, string>
> {
    let reader: CsvReaderType;

    return new TransformStream({
        start(controller) {
            const handleRow = createRowHandler(header, keepBlankRows, (row) =>
                controller.enqueue(row),
            );
            reader = createCsvReader({
                delimiter: readCsvDelimiter(delimiter),
                onRow: (row, _line, isBlank) => {
                    if (!isBlank || !skipBlankLines) handleRow(row);
                },
            });
        },
        transform(chunk) {
            reader.write(chunk);
        },
        flush() {
            reader.end();
        },
    });
}

/** Passes each row on as it is, or as a record under the first row. */
function createRowHandler(
    header: boolean,
    keepBlankRows: boolean,
    emit: (row: string[] | Record<string, string>) => void,
): (row: string[]) => void {
    let headers: string[] | undefined;

    return (row) => {
        if (!header) {
            emit(row);
            return;
        }
        if (headers === undefined) {
            headers = row;
            return;
        }

        const record = createCsvRecord(headers, row, keepBlankRows);
        if (record !== undefined) emit(record);
    };
}
