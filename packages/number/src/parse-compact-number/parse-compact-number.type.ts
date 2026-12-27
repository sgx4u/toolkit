export type ParseCompactNumberArgumentsType = {
    /** The number as written, such as `1.2K` or `2.5 lakh`. */
    text: string;
    /**
     * The locale whose digits, separators and compact suffixes are used. A tag
     * that is not valid, such as `de_DE`, gives `undefined`.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
};
