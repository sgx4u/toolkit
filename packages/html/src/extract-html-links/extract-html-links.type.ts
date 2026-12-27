export type ExtractHtmlLinksArgumentsType = {
    /** The HTML of a fragment or a whole page. */
    html: string;

    /**
     * The address of the page, to resolve its relative addresses against.
     *
     * @defaultValue relative addresses stay as written
     */
    baseUrl?: string;
};

export type HtmlLinkType = {
    /** The address, absolute when `baseUrl` is a URL. */
    url: string;
    /** The readable text of the link on one line, or `""`. */
    text: string;
    /** The words of `rel` in lowercase, each once. */
    rel: string[];
};
