export type HighlightHtmlArgumentsType = {
    /** The HTML of a fragment or a whole page. */
    html: string;

    /**
     * The text to mark, or a list of texts, as a reader sees it: `"a<b"`, not
     * `"a&lt;b"`. A run of whitespace in it matches one in the page. At one
     * place the longest one wins. An empty query marks nothing.
     */
    query: string | readonly string[];

    /**
     * Ignore case and keep accents.
     *
     * @defaultValue true
     */
    ignoreCase?: boolean;

    /**
     * The name of the element around each match. It is written as given, so do
     * not take it from a user.
     *
     * @defaultValue `"mark"`
     */
    tag?: string;

    /**
     * The `class` of each element, escaped.
     *
     * @defaultValue no `class`
     */
    className?: string;
};
