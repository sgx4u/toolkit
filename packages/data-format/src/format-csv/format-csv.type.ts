/** A value `formatCsv` can write as one field. */
export type CsvFieldValueType = string | number | boolean | null | undefined;

/** One CSV record, keyed by column name. */
export type CsvRecordType = Readonly<Record<string, CsvFieldValueType>>;

/** Rows of fields, or records that share a header. */
export type CsvRowsType =
    readonly (readonly CsvFieldValueType[])[] | readonly CsvRecordType[];

export type FormatCsvArgumentsType = {
    /**
     * Rows of fields, or records. A record list writes a header first. An
     * empty list writes the header when `columns` is given, and otherwise
     * `""`.
     */
    rows: CsvRowsType;
    /**
     * The field separator. An empty text, or one with a quote or a line
     * break, is treated as `","`.
     *
     * @defaultValue `","`
     */
    delimiter?: string;
    /**
     * Column names written as the header of a record list, in this order.
     * When omitted, the header is the union of keys in first-seen order.
     * Ignored for rows of fields.
     */
    columns?: readonly string[];
    /**
     * Line ending written after every row.
     *
     * @defaultValue `"\r\n"`
     */
    lineEnding?: "\r\n" | "\n";
    /**
     * When `true`, a text that starts with `=`, `+`, `-`, `@`, one of their
     * full-width forms, a tab or a line break is prefixed with `'`, so a
     * spreadsheet does not run it as a formula. A number is never prefixed:
     * `-5` stays a number, while the text `"-5"` becomes `'-5`.
     *
     * @defaultValue false
     */
    guardFormulas?: boolean;
};
