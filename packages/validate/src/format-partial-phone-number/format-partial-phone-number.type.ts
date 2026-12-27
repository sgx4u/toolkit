export type FormatPartialPhoneNumberArgumentsType = {
    /** What has been typed so far. Characters other than digits are dropped, except a `+` before the first digit. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 country code, used when `text` has no `+`. Matching
     * ignores ASCII case. With no country or an unknown one, the digits stay
     * ungrouped.
     *
     * @defaultValue none, so only the `+` form is grouped
     */
    country?: string;
};
