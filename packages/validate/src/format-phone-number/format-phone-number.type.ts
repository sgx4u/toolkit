/** The written form `formatPhoneNumber` returns. */
export type PhoneNumberFormatType = "e164" | "international" | "national";

export type FormatPhoneNumberArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 country code. Matching ignores ASCII case. When
     * omitted, `text` must be in international form with a leading `+`. An
     * unknown code gives `undefined`.
     *
     * @defaultValue none, so only the `+` form is accepted
     */
    country?: string;
    /**
     * `"e164"` writes `+` and the digits, `"international"` writes `+`, the
     * calling code and the grouped national number, and `"national"` writes
     * the grouped national number with the country's national prefix.
     */
    format: PhoneNumberFormatType;
};
