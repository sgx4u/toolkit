export type HtmlHeadingType = {
    /** The level, from `1` for `h1` to `6` for `h6`. */
    level: number;
    /** The readable text of the heading, on one line. */
    text: string;
    /** The `id` of the heading in the returned HTML. */
    id: string;
};

export type AddHtmlHeadingIdsResultType = {
    /** The HTML with an `id` on every listed heading. */
    html: string;
    /** The headings in document order. */
    headings: HtmlHeadingType[];
};
