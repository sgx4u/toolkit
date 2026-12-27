/** Arguments of `formatUrlForDisplay`. */
export type FormatUrlForDisplayArgumentsType = {
    /**
     * A full URL, `//host`, `host:port` or a relative reference. Other text,
     * such as `example.com`, is a relative path.
     */
    url: string;
    /**
     * The most characters of the result, a positive integer. The host is never
     * cut, so a longer host gives a longer result.
     */
    maximumLength?: number;
};
