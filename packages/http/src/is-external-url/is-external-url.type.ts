/** Arguments of `isExternalUrl`. */
export type IsExternalUrlArgumentsType = {
    /** The link to check: a full URL or a relative reference. */
    url: string;
    /** Your own site, such as `https://example.com`. A path is ignored. */
    origin: string;
    /**
     * Other origins that also count as your own.
     *
     * @defaultValue []
     */
    allowedOrigins?: readonly string[];
};
