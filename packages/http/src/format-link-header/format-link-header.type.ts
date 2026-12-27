/** One link to write. The entries of `parseLinkHeader` fit. */
export type FormatLinkEntryType = {
    /** The URI, percent-encoded, with no space, `<` or `>`. */
    url: string;
    /** The relation or relations, such as `next`. */
    rel?: string | readonly string[];
    /**
     * Other parameters, such as `title`. A name that ends in `*` takes any
     * text and is written encoded.
     */
    parameters?: Readonly<Record<string, string>>;
};
