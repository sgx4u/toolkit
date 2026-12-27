export type ParseLocaleNumberArgumentsType = {
    /** The number as written. */
    text: string;
    /**
     * The locale whose separators are used, and whose digits are read beside 0
     * to 9. A tag that is not valid, such as `de_DE`, gives `undefined`.
     */
    locale: string;
};
