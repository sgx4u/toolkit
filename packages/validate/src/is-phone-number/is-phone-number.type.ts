export type IsPhoneNumberArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 country code. Matching ignores ASCII case. When
     * omitted, `text` must be in international form with a leading `+`. An
     * unknown code gives `false`.
     *
     * @defaultValue none, so only the `+` form is accepted
     */
    country?: string;
};
