export type FindPhoneNumbersArgumentsType = {
    /** The text to search. */
    text: string;
    /**
     * ISO 3166-1 alpha-2 codes of the countries whose national numbers to
     * find, tried in this order. An unknown code finds nothing. A number with
     * a `+` is found whatever this says.
     *
     * @defaultValue `[]`, so only numbers with `+` are found
     */
    countries?: readonly string[];
};

/** A telephone number found in a text. */
export type PhoneNumberMatchType = {
    /** The number as the text writes it. */
    text: string;
    /** The number as `+` and digits. */
    e164: string;
    /** Index of the first character of the number in the searched text. */
    start: number;
    /** Index after the last character, so `slice(start, end)` is `text`. */
    end: number;
};
