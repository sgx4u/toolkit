export type GetPhoneNumberIssueArgumentsType = {
    /** The text to check. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 code of the country a number without `+` is in. Case
     * is ignored.
     */
    country?: string;
};

/** Why text is not a telephone number. */
export type PhoneNumberIssueType =
    | "empty"
    | "invalidCharacters"
    | "missingCountry"
    | "unknownCountry"
    | "unknownCallingCode"
    | "tooShort"
    | "tooLong"
    | "invalidNumber";
