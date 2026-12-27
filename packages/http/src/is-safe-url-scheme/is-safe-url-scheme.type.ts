/** Arguments of `isSafeUrlScheme` and `sanitizeUrl`. */
export type SafeUrlArgumentsType = {
    /** A full URL or a relative reference. */
    url: string;
    /**
     * The schemes that are safe, without the colon. `javascript` and
     * `vbscript` are refused even when listed.
     *
     * @defaultValue ["http", "https", "mailto", "tel"]
     */
    allowedSchemes?: readonly string[];
};
