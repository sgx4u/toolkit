export type ParseCurrencyArgumentsType = {
    /** The amount as written, with or without a currency mark. */
    text: string;
    /**
     * The locale whose separators are used, and whose digits are read beside 0
     * to 9. A tag that is not valid, such as `de_DE`, gives `undefined`.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
};
