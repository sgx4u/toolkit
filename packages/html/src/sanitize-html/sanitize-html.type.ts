export type SanitizeHtmlArgumentsType = {
    /** The untrusted HTML. */
    html: string;

    /**
     * The elements to keep. The list replaces the default one.
     *
     * @defaultValue the text, list, table, link and image elements
     */
    allowedTags?: readonly string[];

    /**
     * The attributes to keep, by element name. `"*"` lists those of every
     * element. The object replaces the default one.
     *
     * @defaultValue `title`, `lang` and `dir` everywhere, and `href`, `src`,
     * `alt` and the like where they belong
     */
    allowedAttributes?: Readonly<Record<string, readonly string[]>>;

    /**
     * The schemes an address may have. A relative address is always kept.
     *
     * @defaultValue `["http", "https", "mailto", "tel"]`
     */
    allowedSchemes?: readonly string[];
};
