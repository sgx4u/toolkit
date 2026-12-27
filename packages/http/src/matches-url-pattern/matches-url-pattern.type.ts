/** Arguments of `matchesUrlPattern`. */
export type MatchesUrlPatternArgumentsType = {
    /** A full URL. */
    url: string;
    /**
     * Patterns such as `https://*.example.com:8080/files/**`: a scheme, a host,
     * an optional port and an optional path. In the host, `*` is one whole
     * label, and a number when the other labels are numbers. The port `*` is
     * any port. In the path, `*` is any text of one segment and `**` any number
     * of segments. A pattern without a path allows every path.
     */
    patterns: readonly string[];
};
