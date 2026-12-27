/** The kind of line a number belongs to in its numbering plan. */
export type PhoneNumberKindType =
    | "fixedLine"
    | "mobile"
    | "fixedLineOrMobile"
    | "tollFree"
    | "premiumRate"
    | "sharedCost"
    | "voip"
    | "personalNumber"
    | "pager"
    | "uan"
    | "voicemail";

export type ParsePhoneNumberArgumentsType = {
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
};

/** A telephone number split into its parts. */
export type ParsedPhoneNumberType = {
    /**
     * ISO 3166-1 alpha-2 code of the number's own country, which can differ
     * from the `country` argument. `undefined` for a calling code that belongs
     * to no country, such as `+800`.
     */
    country: string | undefined;
    /** The calling code without `+`, such as `"44"`. */
    callingCode: string;
    /** The digits after the calling code, without the trunk prefix. */
    nationalNumber: string;
    /**
     * The kind of line. `"fixedLineOrMobile"` means the plan does not tell the
     * two apart, as in the United States and Canada. `"uan"` is a universal
     * access number, one number that a company has for all its offices.
     */
    type: PhoneNumberKindType;
};
