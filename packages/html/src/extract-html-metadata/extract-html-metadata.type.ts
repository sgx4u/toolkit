export type ExtractHtmlMetadataArgumentsType = {
    /** The HTML of the page. */
    html: string;

    /**
     * The address of the page, to resolve its relative addresses against.
     *
     * @defaultValue relative addresses stay as written
     */
    baseUrl?: string;
};

/** What a page says about itself. A field the page does not give is left out. */
export type HtmlMetadataType = {
    /** `og:title`, `twitter:title` or `<title>`. */
    title?: string;

    /** `og:description`, `twitter:description` or the `description` meta. */
    description?: string;

    /** The address of the preview picture, from Open Graph or Twitter. */
    image?: string;

    /** `og:site_name` or `application-name`. */
    siteName?: string;

    /** `og:url` or the `canonical` link. */
    canonicalUrl?: string;

    /** The address of the `icon` link, or else of `apple-touch-icon`. */
    icon?: string;

    /** The `lang` of `<html>`, or else `og:locale` with `-`. */
    language?: string;

    /** `og:type`, such as `"article"`. */
    type?: string;

    /**
     * The `article:author` or `author` meta, or else the names of the authors
     * of a JSON-LD article, joined with `", "`.
     */
    author?: string;

    /** `article:published_time` or `datePublished`, as written. */
    publishedTime?: string;

    /** `article:modified_time` or `dateModified`, as written. */
    modifiedTime?: string;

    /** The RSS, Atom and JSON feeds the page links to. */
    feeds?: HtmlFeedType[];
};

export type HtmlFeedType = {
    /** The address of the feed. */
    url: string;

    /** The `title` of the link, left out when there is none. */
    title?: string;

    /** The media type, such as `"application/rss+xml"`. */
    type: string;
};
