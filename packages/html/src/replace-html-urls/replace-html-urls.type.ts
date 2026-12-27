export type HtmlUrlType = {
    /** The address, with references decoded and without surrounding spaces. */
    url: string;
    /** The name of the element, in lowercase, such as `"a"` or `"img"`. */
    tag: string;
    /** The name of the attribute, in lowercase, such as `"href"`. */
    attribute: string;
};

export type ReplaceHtmlUrlsArgumentsType = {
    /** The HTML of a fragment or a whole page. */
    html: string;

    /**
     * Gives the address to write in place of one. `undefined`, or the same
     * address, leaves it as written.
     */
    replace: (link: HtmlUrlType) => string | undefined;
};
