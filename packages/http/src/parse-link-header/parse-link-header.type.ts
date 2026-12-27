/** One link of an HTTP `Link` header. */
export type LinkHeaderEntryType = {
    /** The URI inside `<` and `>`. */
    url: string;
    /**
     * The `rel` values, lowercased, in the order they were written. Empty
     * when the link has no `rel`.
     */
    rel: string[];
    /**
     * Other parameters, names lowercased. The first of a repeated name is
     * kept. A `title*` value is decoded per RFC 8187 when the encoding is
     * valid.
     */
    parameters: Record<string, string>;
};
