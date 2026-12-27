/** A media type with its parameters. */
export type ContentTypeEntryType = {
    /** The type and subtype, lowercased, such as `text/html`. */
    mediaType: string;
    /** The part before `/`, lowercased. */
    type: string;
    /** The part after `/`, lowercased, with any suffix. */
    subtype: string;
    /** The part of the subtype after the last `+`, such as `json`. */
    suffix?: string;
    /** The `charset` parameter, lowercased. */
    charset?: string;
    /** The `boundary` parameter, as written. */
    boundary?: string;
    /** Every parameter, names lowercased and values unquoted. */
    parameters: Record<string, string>;
};
