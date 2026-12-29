import { setOwnKey } from "./record-keys.util.js";

/** A fault the reader meets inside one cell. */
export type CsvReaderProblemType = {
    /** What is wrong with the cell. */
    type: "unclosed-quote" | "text-after-quote";
    /** The line of the text the fault is on, from 1. */
    line: number;
    /** The row the cell is in, from 1. */
    row: number;
    /** The cell's place in its row, from 1. */
    column: number;
};

/** What `createCsvReader` takes. */
export type CsvReaderArgumentsType = {
    /** A separator that `readCsvDelimiter` returned. */
    delimiter: string;
    /**
     * Called with each row, the line it starts on, from 1, and whether that
     * line holds nothing, not even quotes.
     */
    onRow: (row: string[], line: number, isBlank: boolean) => void;
    /**
     * Called for a fault inside a cell. Lines are counted inside quoted
     * fields only when this is given.
     */
    onProblem?: (problem: CsvReaderProblemType) => void;
};

/** A reader that takes CSV text in pieces. */
export type CsvReaderType = {
    /** Reads the next piece of the text. */
    write: (chunk: string) => void;
    /** Reads what is left, once the text is over. */
    end: () => void;
};

/**
 * The separator a CSV function uses: `","` when the given one is empty or
 * holds a quote or a line break.
 *
 * @example
 * readCsvDelimiter("") // ","
 */
export function readCsvDelimiter(delimiter: string): string {
    return delimiter.length === 0 || /["\r\n]/u.test(delimiter)
        ? ","
        : delimiter;
}

/**
 * Reads CSV text, given whole or in pieces cut at any place, one row at a
 * time. It is the only CSV reader, so every function sees the same rows. A byte
 * order mark at the start is skipped.
 *
 * @example
 * const reader = createCsvReader({ delimiter: ",", onRow: console.log });
 * reader.write('a,"b');
 * reader.write('c"');
 * reader.end(); // logs ["a", "bc"] 1 false
 */
export function createCsvReader({
    delimiter,
    onRow,
    onProblem,
}: CsvReaderArgumentsType): CsvReaderType {
    const first = delimiter.charCodeAt(0);
    let state: "start" | "plain" | "quoted" | "quote" = "start";
    let row: string[] = [];
    let field = "";
    let held = "";
    let isAtStart = true;
    let isAfterCarriageReturn = false;
    let line = 1;
    let rowLine = 1;
    let rowNumber = 1;
    let quoteLine = 1;
    let hasQuotes = false;
    // Kept here because reading it back from `field` makes the engine copy the
    // whole field.
    let isAfterQuotedCarriageReturn = false;

    /** Ends the row with the current field and hands it over. */
    function finishRow(): void {
        row.push(field);
        const finished = row;
        const startLine = rowLine;
        const isBlank = row.length === 1 && field === "" && !hasQuotes;
        row = [];
        hasQuotes = false;
        field = "";
        state = "start";
        rowNumber += 1;
        rowLine = line;
        onRow(finished, startLine, isBlank);
    }

    /** Reports a fault in the current cell. */
    function report(type: CsvReaderProblemType["type"], at: number): void {
        onProblem?.({
            type,
            line: at,
            row: rowNumber,
            column: row.length + 1,
        });
    }

    /** Adds quoted text to the field and counts its line breaks. */
    function addQuoted(part: string): void {
        if (onProblem !== undefined) {
            for (let index = 0; index < part.length; index += 1) {
                const code = part.charCodeAt(index);
                if (
                    code === 13 ||
                    (code === 10 && !isAfterQuotedCarriageReturn)
                ) {
                    line += 1;
                }

                isAfterQuotedCarriageReturn = code === 13;
            }
        }

        field += part;
    }

    /**
     * Reads an unquoted part, from `start` up to and including the next
     * delimiter or line break, and returns where to read on.
     */
    function readPlain(text: string, start: number): number {
        let index = start;
        for (; index < text.length; index += 1) {
            const code = text.charCodeAt(index);
            if (code === 10 || code === 13) break;
            if (code !== first) continue;
            if (delimiter.length === 1 || text.startsWith(delimiter, index)) {
                break;
            }
            // The chunk may end inside a delimiter of several characters.
            if (
                text.length - index < delimiter.length &&
                delimiter.startsWith(text.slice(index))
            ) {
                field += text.slice(start, index);
                held = text.slice(index);

                return text.length;
            }
        }

        field += text.slice(start, index);
        if (index === text.length) return index;

        const code = text.charCodeAt(index);
        if (code !== 10 && code !== 13) {
            row.push(field);
            field = "";
            state = "start";

            return index + delimiter.length;
        }

        isAfterCarriageReturn = code === 13;
        line += 1;
        finishRow();

        return index + 1;
    }

    return {
        write(chunk) {
            const text = held + chunk;
            held = "";
            let index = isAtStart && text.startsWith("\uFEFF") ? 1 : 0;
            if (text !== "") isAtStart = false;
            while (index < text.length) {
                if (isAfterCarriageReturn) {
                    isAfterCarriageReturn = false;
                    if (text.charCodeAt(index) === 10) {
                        index += 1;
                        continue;
                    }
                }
                if (state === "quoted") {
                    const quote = text.indexOf('"', index);
                    const end = quote === -1 ? text.length : quote;
                    addQuoted(text.slice(index, end));
                    if (quote !== -1) state = "quote";
                    index = end + 1;
                    continue;
                }

                const isQuote = text.charCodeAt(index) === 34;
                if (state === "start" && isQuote) {
                    state = "quoted";
                    hasQuotes = true;
                    quoteLine = line;
                    isAfterQuotedCarriageReturn = false;
                    index += 1;
                    continue;
                }
                if (state === "quote") {
                    if (isQuote) {
                        field += '"';
                        isAfterQuotedCarriageReturn = false;
                        state = "quoted";
                        index += 1;
                        continue;
                    }
                    if (
                        !text.startsWith(delimiter, index) &&
                        !/[\r\n]/u.test(text.charAt(index))
                    ) {
                        report("text-after-quote", line);
                    }
                }

                state = "plain";
                index = readPlain(text, index);
            }
        },
        end() {
            field += held;
            held = "";
            if (state === "quoted") report("unclosed-quote", quoteLine);
            if (state !== "start" || row.length > 0) finishRow();
        },
    };
}

/**
 * The record of one row under the names of a header, or `undefined` for a
 * blank line under two names or more, unless `keepBlankRows` is `true`. A later
 * duplicate name wins, a missing field is `""` and an extra field is dropped.
 *
 * @example
 * createCsvRecord(["name", "city"], ["Ada"]) // { name: "Ada", city: "" }
 */
export function createCsvRecord(
    headers: readonly string[],
    row: readonly string[],
    keepBlankRows = false,
): Record<string, string> | undefined {
    const isBlank = headers.length > 1 && row.length === 1 && row[0] === "";
    if (isBlank && !keepBlankRows) return undefined;
    const record: Record<string, string> = {};
    for (let column = 0; column < headers.length; column += 1) {
        setOwnKey(record, headers[column] as string, row[column] ?? "");
    }

    return record;
}
