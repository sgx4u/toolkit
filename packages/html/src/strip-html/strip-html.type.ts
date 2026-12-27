export type StripHtmlArgumentsType = {
    /** The HTML of a fragment or a whole page. */
    html: string;

    /**
     * Whether to write the address of each link after its text.
     *
     * @defaultValue `false`
     */
    includeLinks?: boolean;

    /**
     * The address of the page, to resolve the addresses of its links against.
     * It is read only with `includeLinks`.
     *
     * @defaultValue relative addresses stay as written
     */
    baseUrl?: string;
};
