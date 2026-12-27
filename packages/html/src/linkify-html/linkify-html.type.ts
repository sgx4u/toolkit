export type LinkifyHtmlArgumentsType = {
    /** The HTML of a fragment or a whole page. */
    html: string;

    /**
     * The `target` of every added link, such as `"_blank"`. With it, `rel`
     * also holds `noopener noreferrer`.
     *
     * @defaultValue no `target`
     */
    target?: string;

    /**
     * The `rel` of every added link, such as `"nofollow ugc"`.
     *
     * @defaultValue no `rel`, or `noopener noreferrer` with a `target`
     */
    rel?: string;
};
