/** The arguments of `createCsvFormatStream`. */
export type CreateCsvFormatStreamArgumentsType = {
    /**
     * The field separator. An empty text, or one with a quote or a line
     * break, is treated as `","`.
     *
     * @defaultValue `","`
     */
    delimiter?: string;
    /**
     * Column names written as the header of records, in this order. Ignored
     * for rows of fields.
     *
     * @defaultValue the keys of the first record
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
     * full-width forms, a tab or a line break is prefixed with `'`, as
     * `formatCsv` does.
     *
     * @defaultValue false
     */
    guardFormulas?: boolean;
};
