/** One language range of an `Accept-Language` header. */
export type AcceptLanguageEntryType = {
    /** The tag as written, including `*`. */
    tag: string;
    /** The quality from 0 to 1. A missing `q` is 1. */
    quality: number;
};
