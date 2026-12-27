/** The arguments of `createCsvParseStream`. */
export type CreateCsvParseStreamArgumentsType = {
    /**
     * The field separator. An empty text, or one with a quote or a line
     * break, is treated as `","`.
     *
     * @defaultValue `","`
     */
    delimiter?: string;
    /**
     * When `true`, the first row names the fields and each later row comes
     * out as a record.
     *
     * @defaultValue false
     */
    header?: boolean;
    /**
     * With `header`, whether a blank line gives a record whose values are all
     * `""` instead of being skipped. Under a single name it gives that record
     * either way. Without `header` a blank line is a row of one empty
     * field. The line break that ends the text never makes a row.
     *
     * @defaultValue false
     */
    keepBlankRows?: boolean;
    /**
     * Whether a line that holds nothing gives no row and no record, also with
     * `keepBlankRows`. A line of `""` holds an empty value, so it stays.
     *
     * @defaultValue false
     */
    skipBlankLines?: boolean;
};
