/** One media range of an `Accept` header. */
export type AcceptEntryType = {
    /** The range, lowercased, such as `text/html`, `image/*` or `*\/*`. */
    mediaType: string;
    /** The `q` value, from 0 to 1. */
    quality: number;
    /** The parameters before `q`, names lowercased. */
    parameters: Record<string, string>;
};
