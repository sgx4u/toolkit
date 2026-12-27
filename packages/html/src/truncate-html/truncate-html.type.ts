export type TruncateHtmlArgumentsType = {
    /** The HTML to shorten. */
    html: string;

    /**
     * The most characters of visible text in the result, the ellipsis
     * included. A negative number or `NaN` is `0`.
     */
    maximumLength: number;

    /**
     * The plain text put where the text is cut. It is escaped, except inside
     * `<xmp>` and `<plaintext>`, whose content a browser shows as written.
     *
     * @defaultValue `"…"`
     */
    ellipsis?: string;
};
