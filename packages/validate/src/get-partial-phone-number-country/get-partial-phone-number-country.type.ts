export type GetPartialPhoneNumberCountryArgumentsType = {
    /** What has been typed so far. Characters other than digits are dropped, except a `+` before the first digit. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 code of the country picker's current value. Matching
     * ignores ASCII case. It is kept while the number can still be its own, and
     * it is the answer for text without a `+`. An unknown code counts as none.
     *
     * @defaultValue none
     */
    country?: string;
};
