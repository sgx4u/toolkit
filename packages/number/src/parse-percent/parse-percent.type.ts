export type ParsePercentArgumentsType = {
    /** The percentage as written, with or without the percent sign. */
    text: string;
    /**
     * The locale whose digits, separators and percent sign are used. A tag
     * that is not valid, such as `de_DE`, gives `undefined`.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
};
